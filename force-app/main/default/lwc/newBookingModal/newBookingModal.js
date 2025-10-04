import { api, track } from 'lwc';
import LightningModal from 'lightning/modal';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getAvailableRooms from '@salesforce/apex/BookingController.getAvailableRooms';
import createBooking from '@salesforce/apex/BookingController.createBooking';

export default class NewBookingModal extends LightningModal {
    @track checkInDate = '';
    @track checkOutDate = '';
    @track nights = 0;
    @track guests = 1;

    @track selectedRoomType = '';
    @track rooms = [];

    connectedCallback() {
        // optional: preload today's date as default
        const today = new Date().toISOString().slice(0, 10);
        if (!this.checkInDate) this.checkInDate = today;
        if (!this.checkOutDate) this.checkOutDate = today;
        this.loadRooms();
    }

    async loadRooms() {
        if (!this.checkInDate || !this.checkOutDate) return;

        try {
            const result = await getAvailableRooms({
                checkInDate: this.checkInDate,
                checkOutDate: this.checkOutDate
            });

            this.rooms = result.map(r => ({
                id: r.Id,
                name: `${r.Room_Number__c} | ${r.Room_Type__c}`,
                type: r.Room_Type__c,
                price: r.Price_per_Night__c,
                capacity: r.Capacity__c,
                amenities: r.Amenities__c,
                checked: false
            }));
        } catch (error) {
            this.showToast('Error', 'Unable to fetch available rooms', 'error');
        }
    }

    get roomTypeOptions() {
        const types = [...new Set(this.rooms.map(r => r.type))];
        return [{ label: 'All', value: '' }, ...types.map(t => ({ label: t, value: t }))];
    }

    get filteredRooms() {
        if (!this.selectedRoomType) return this.rooms;
        return this.rooms.filter(r => r.type === this.selectedRoomType);
    }

    handleRoomTypeFilterChange(event) {
        this.selectedRoomType = event.detail.value;
    }

    handleRoomToggle(event) {
        const roomId = event.target.dataset.id;
        this.rooms = this.rooms.map(r => r.id === roomId ? { ...r, checked: event.target.checked } : r);
    }

    handleGuestsChange(event) {
        const newGuests = parseInt(event.target.value, 10) || 1;
        if (newGuests < 1) {
            this.showToast('Error', 'Number of guests must be at least 1.', 'error');
            this.guests = 1;
            return;
        }

        const selectedRooms = this.rooms.filter(r => r.checked);
        if (selectedRooms.length) {
            const totalCapacity = selectedRooms.reduce((sum, r) => sum + r.capacity, 0);
            if (newGuests > totalCapacity) {
                this.showToast('Error', `Guests exceed total capacity (${totalCapacity}).`, 'error');
                this.guests = totalCapacity; // auto-correct
                return;
            }
        }

        this.guests = newGuests;
    }

    handleDateChange(event) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (event.target.label === 'Check-In Date') {
            const newCheckIn = new Date(event.target.value);
            if (newCheckIn < today) {
                this.showToast('Error', 'Check-In date cannot be in the past.', 'error');
                event.target.value = this.checkInDate; // reset to previous valid
                return;
            }
            this.checkInDate = event.target.value;
        }

        if (event.target.label === 'Check-Out Date') {
            const newCheckOut = new Date(event.target.value);
            if (this.checkInDate) {
                const checkIn = new Date(this.checkInDate);
                if (newCheckOut <= checkIn) {
                    this.showToast('Error', 'Check-Out date must be after Check-In date.', 'error');
                    event.target.value = this.checkOutDate; // reset to previous valid
                    return;
                }
            }
            this.checkOutDate = event.target.value;
        }

        // update nights when both are valid
        if (this.checkInDate && this.checkOutDate) {
            const diff = (new Date(this.checkOutDate) - new Date(this.checkInDate)) / (1000 * 60 * 60 * 24);
            this.nights = diff > 0 ? diff : 0;
            this.loadRooms();
        }
    }

    get totalPrice() {
        return this.rooms
            .filter(r => r.checked)
            .reduce((sum, r) => sum + (r.price * this.nights), 0);
    }

    handleClear() {
        this.rooms = this.rooms.map(r => ({ ...r, checked: false }));
        this.guests = 1;
        this.selectedRoomType = '';
    }

    validateBooking() {
        // final safety check before booking
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const checkIn = new Date(this.checkInDate);
        const checkOut = new Date(this.checkOutDate);

        if (!this.checkInDate) {
            this.showToast('Error', 'Please select a Check-In Date.', 'error');
            return false;
        }
        if (checkIn < today) {
            this.showToast('Error', 'Check-In date cannot be in the past.', 'error');
            return false;
        }
        if (!this.checkOutDate) {
            this.showToast('Error', 'Please select a Check-Out Date.', 'error');
            return false;
        }
        if (checkOut <= checkIn) {
            this.showToast('Error', 'Check-Out date must be after Check-In date.', 'error');
            return false;
        }

        const selectedRooms = this.rooms.filter(r => r.checked);
        if (selectedRooms.length === 0) {
            this.showToast('Error', 'Please select at least one room.', 'error');
            return false;
        }

        const totalCapacity = selectedRooms.reduce((sum, r) => sum + r.capacity, 0);
        if (this.guests < 1) {
            this.showToast('Error', 'Number of guests must be at least 1.', 'error');
            return false;
        }
        if (this.guests > totalCapacity) {
            this.showToast('Error', `Number of guests must exactly match total room capacity (${totalCapacity}).`, 'error');
            return false;
        }

        const diff = (checkOut - checkIn) / (1000 * 60 * 60 * 24);
        if (diff <= 0) {
            this.showToast('Error', 'Invalid booking duration. Stay must be at least 1 night.', 'error');
            return false;
        }

        return true;
    }

    @api async handleBook() {
        if (!this.validateBooking()) return;

        const selectedRoomIds = this.rooms.filter(r => r.checked).map(r => r.id);

        try {
            const reservationId = await createBooking({
                checkInDate: this.checkInDate,
                checkOutDate: this.checkOutDate,
                numberOfGuests: this.guests,
                roomIds: selectedRoomIds
            });

            this.showToast('Success', 'Booking created successfully!', 'success');

            this.close({
                reservationId,
                rooms: this.rooms.filter(r => r.checked),
                guests: this.guests,
                totalPrice: this.totalPrice
            });

        } catch (error) {
            this.showToast('Error', error?.body?.message || 'Booking failed', 'error');
        }
    }

    showToast(title, message, variant = 'info') {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}