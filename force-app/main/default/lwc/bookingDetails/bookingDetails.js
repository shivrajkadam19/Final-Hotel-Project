import { LightningElement, track, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { CurrentPageReference, NavigationMixin } from 'lightning/navigation';
import getRoomsForReservation from '@salesforce/apex/BookingController.getRoomsForReservation';
import getRequestsforReservation from '@salesforce/apex/ServiceRequestController.getRequestsforReservation';
import updateBookingStatusToCheckIn from '@salesforce/apex/BookingController.updateBookingStatusToCheckIn';
import updateBookingStatusToCheckOut from '@salesforce/apex/BookingController.updateBookingStatusToCheckOut';
import updateBookingStatusToPaid from '@salesforce/apex/BookingController.updateBookingStatusToPaid';
import getBookingById from '@salesforce/apex/BookingController.getBookingById';
import { refreshApex } from '@salesforce/apex';

// modal components (your custom pattern)
import cancelBookingModal from 'c/cancelBookingModal';
import newServiceRequestModal from 'c/newServiceRequestModal';

export default class BookingDetails extends NavigationMixin(LightningElement) {
    id;
    name;

    @track lineItems = [];
    @track serviceRequests = [];
    @track reservation = null;
    @track isLoading = true;

    // Tab state
    activeTab = 'related';

    // store wire results for refreshApex
    wiredBookingResult;
    wiredRequestsResult;
    wiredRoomsResult;

    // ----------------------------
    // URL state
    // ----------------------------
    @wire(CurrentPageReference)
    getStateParameters(currentPageReference) {
        if (currentPageReference) {
            const state = currentPageReference.state || {};
            if (state.id) {
                this.id = state.id;
                this.isLoading = true; // trigger spinner while wires fetch
            }
            if (state.name) this.name = state.name;
        }
    }

    // ----------------------------
    // UI Helpers (derived)
    // ----------------------------
    get isReservationNotConfirm() {
        return this.reservation?.Status__c === 'Requested';
    }
    get isBookingConfirmed() {
        return this.reservation?.Status__c === 'Confirmed';
    }
    get isReservationCancelled() {
        return this.reservation?.Status__c === 'Cancelled';
    }
    get isBookingCheckIn() {
        return this.reservation?.Status__c === 'Checked-In';
    }
    get isBookingPaid() {
        return this.reservation?.Payment_Status__c === 'Paid';
    }
    get isBookingCheckedOut() {
        return this.reservation?.Status__c === 'Checked-Out';
    }
    get showCancellationReason() {
        return (
            this.reservation?.Status__c === 'Cancelled' &&
            this.reservation?.Cancellation_Reason__c
        );
    }
    get showCreateNewService() {
        const validStatuses = ['Checked-In'];
        return validStatuses.includes(this.reservation?.Status__c);
    }

    // ----------------------------
    // Table Columns (unchanged)
    // ----------------------------
    serviceRequestColumns = [
        { label: 'Service Number', fieldName: 'Name', type: 'text' },
        { label: 'Request Type', fieldName: 'Request_Type__c', type: 'text' },
        { label: 'Status', fieldName: 'Status__c', type: 'text' },
        { label: 'Room Assigned', fieldName: 'RoomName', type: 'text' },
        { label: 'Requested Date', fieldName: 'Requested_Date__c', type: 'text' }
    ];

    lineItemColumns = [
        { label: 'Room Number', fieldName: 'RoomName', type: 'text' },
        { label: 'Room Type', fieldName: 'RoomType', type: 'text' },
        { label: 'Capacity', fieldName: 'Capacity', type: 'text' },
        { label: 'Price per Night', fieldName: 'Price_per_Night__c', type: 'text' },
        { label: 'Number of Nights', fieldName: 'Number_of_Nights__c', type: 'text' },
        { label: 'Total Price', fieldName: 'Line_Total__c', type: 'text' },
    ];

    // ----------------------------
    // Wires
    // ----------------------------
    @wire(getRequestsforReservation, { reservationId: '$id' })
    wiredRequests(result) {
        this.wiredRequestsResult = result;
        const { data, error } = result;
        if (data) {
            this.serviceRequests = data.map(item => ({
                ...item,
                RoomName: item.Room__r?.Name
            }));
        } else if (error) {
            this.serviceRequests = [];
            console.error('Error fetching service requests:', error);
            this.showToast('Error', 'Failed to load service requests', 'error');
        }
    }

    @wire(getRoomsForReservation, { reservationId: '$id' })
    wiredRooms(result) {
        this.wiredRoomsResult = result;
        const { data, error } = result;
        if (data) {
            this.lineItems = data.map(item => ({
                ...item,
                RoomName: item.Room__r?.Room_Number__c,
                RoomType: item.Room__r?.Room_Type__c,
                Capacity: item.Room__r?.Capacity__c
            }));
        } else if (error) {
            this.lineItems = [];
            console.error('Error fetching rooms:', error);
            this.showToast('Error', 'Failed to load rooms', 'error');
        }
    }

    @wire(getBookingById, { reservationId: '$id' })
    wiredBooking(result) {
        this.wiredBookingResult = result;
        const { data, error } = result;
        if (data) {
            // create a shallow copy so reassignments are reactive
            this.reservation = { ...data };
        } else if (error) {
            console.error('Error fetching booking:', error);
            this.reservation = null;
            this.showToast('Error', 'Failed to load reservation', 'error');
        }
        this.isLoading = false;
    }

    // ----------------------------
    // Actions — keep behavior simple + reactive
    // ----------------------------
    async switchTab(event) {
        this.activeTab = event.target.value;
        this.isLoading = true;
        try {
            // refresh all related wires
            await Promise.all([
                refreshApex(this.wiredBookingResult),
                refreshApex(this.wiredRequestsResult),
                refreshApex(this.wiredRoomsResult)
            ]);
        } catch (e) {
            console.error('Refresh error', e);
            this.showToast('Error', 'Failed to refresh data', 'error');
        } finally {
            this.isLoading = false;
        }
    }

    navigateBack() {
        this[NavigationMixin.Navigate]({
            type: 'comm__namedPage',
            attributes: { pageName: 'booking' }
        });
    }

    // New service request via modal
    async handleNewServiceRequest() {
        try {
            const result = await newServiceRequestModal.open({
                size: 'small',
                description: 'New Service Request',
                bookingId: this.id,
                bookingName: this.name,
                rooms: this.lineItems,
                reservationId: this.id
            });

            if (result?.status === 'success') {
                this.showToast('Success', 'Service Request created!', 'success');
                await refreshApex(this.wiredRequestsResult);
            }
        } catch (error) {
            console.error(error);
            this.showToast('Error', 'Could not create service request', 'error');
        }
    }

    // Check-in: cannot check-in before the check-in date
    async handleCheckIn() {
        if (!this.reservation) return;
        if (this.reservation.Check_In_Date__c) {
            const checkInDate = new Date(this.reservation.Check_In_Date__c);
            const today = new Date();
            // normalize to local midnight for fair compare
            checkInDate.setHours(0, 0, 0, 0);
            today.setHours(0, 0, 0, 0);

            if (checkInDate > today) {
                this.showToast('Check In', 'Cannot check in before the check-in date.', 'info');
                return;
            }
        }

        this.isLoading = true;
        const prev = { ...this.reservation }; // in case we need to rollback

        try {
            // optimistic UI update
            this.reservation = { ...this.reservation, Status__c: 'Checked-In' };
            await updateBookingStatusToCheckIn({ reservationId: this.reservation.Id });
            // ensure server truth by refreshing
            await refreshApex(this.wiredBookingResult);
            this.showToast('Success', 'Check-in completed successfully!', 'success');
        } catch (error) {
            console.error('CheckIn error', error);
            // rollback
            this.reservation = prev;
            this.showToast('Error', (error?.body?.message || error?.message) || 'Failed to check in.', 'error');
        } finally {
            this.isLoading = false;
        }
    }

    // Payment
    async handlePayment() {
        if (!this.reservation) return;
        this.isLoading = true;
        const prev = { ...this.reservation };

        try {
            // optimistic
            this.reservation = { ...this.reservation, Payment_Status__c: 'Paid' };
            await updateBookingStatusToPaid({ reservationId: this.reservation.Id });
            await refreshApex(this.wiredBookingResult);
            this.showToast('Success', 'Payment completed successfully!', 'success');
        } catch (error) {
            console.error('Payment error', error);
            this.reservation = prev;
            this.showToast('Error', (error?.body?.message || error?.message) || 'Failed to make payment.', 'error');
        } finally {
            this.isLoading = false;
        }
    }

    // Check Out - must be paid before checkout
    async handleCheckOut() {
        if (!this.reservation) return;
        if (this.reservation.Payment_Status__c !== 'Paid') {
            this.showToast('Check Out', 'Cannot check out before payment.', 'error');
            return;
        }

        this.isLoading = true;
        const prev = { ...this.reservation };

        try {
            // optimistic UI
            this.reservation = { ...this.reservation, Status__c: 'Checked-Out' };
            await updateBookingStatusToCheckOut({ reservationId: this.reservation.Id });
            await refreshApex(this.wiredBookingResult);
            this.showToast('Success', 'Check-Out completed successfully!', 'success');
        } catch (error) {
            console.error('CheckOut error', error);
            this.reservation = prev;
            this.showToast('Error', (error?.body?.message || error?.message) || 'Failed to check out.', 'error');
        } finally {
            this.isLoading = false;
        }
    }

    // Cancel booking modal
    async openCancelBookingModal() {
        try {
            const result = await cancelBookingModal.open({
                size: 'small',
                description: 'Cancel booking',
                bookingId: this.id,
                bookingName: this.name
            });

            if (result?.status === 'success') {
                this.showToast('Success', `Booking ${this.name} cancelled successfully.`, 'success');
                await refreshApex(this.wiredBookingResult);
            } else if (result?.status === 'error') {
                this.showToast('Error', result.message, 'error');
            }
        } catch (error) {
            console.error('Cancel modal error', error);
            this.showToast('Error', 'Failed to cancel booking', 'error');
        }
    }

    // ----------------------------
    // Helpers
    // ----------------------------
    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}