import { LightningElement, track, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';
import getPendingBookings from '@salesforce/apex/BookingControllerManager.getPendingBookings';
import confirmBooking from '@salesforce/apex/BookingControllerManager.confirmBooking';
import { NavigationMixin } from 'lightning/navigation';

export default class ManagerBookingRequests extends NavigationMixin(LightningElement) {
    @track bookings = [];
    @track error;
    wiredBookingsResult;

    columns = [
        { label: 'Booking Number', fieldName: 'name' },
        { label: 'Check-In Date', fieldName: 'date', type: 'date' },
        {
            type: 'button',
            typeAttributes: {
                label: 'Approve',
                name: 'approve',
                title: 'Approve booking',
                variant: 'success'
            }
        },
        {
            type: 'button',
            typeAttributes: {
                label: 'View',
                name: 'view',
                title: 'View Booking',
                variant: 'brand-outline'
            }
        }
    ];

    @wire(getPendingBookings)
    wiredBookings(result) {
        this.wiredBookingsResult = result;
        const { data, error } = result;

        if (data) {
            this.bookings = data.map(res => ({
                id: res.Id,
                name: res.Name,
                date: res.Check_In_Date__c,
            }));
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.bookings = [];
            this.showToast('Error', error.body && error.body.message ? error.body.message : 'Failed to fetch bookings', 'error');
        }
    }


    // Handle button click
    async handleRowAction(event) {
        const actionName = event.detail.action.name;
        const row = event.detail.row;

        if (actionName === 'approve' && row?.id) {
            await this.handleApprove(row.id, row.name);
        }

        if (actionName === 'view' && row?.id) {
            this[NavigationMixin.Navigate](
                {
                    type: 'standard__recordPage',
                    attributes: {
                        recordId: row.id,
                        actionName: 'view',
                    },
                }
            );
        }
    }

    // Approve booking
    async handleApprove(reservationId, bookingName) {
        try {
            await confirmBooking({ reservationId });
            this.showToast('Success', `Booking ${bookingName} approved.`, 'success');
            await refreshApex(this.wiredBookingsResult);
        } catch (error) {
            this.showToast('Error', error.body && error.body.message ? error.body.message : 'Error approving booking', 'error');
        }
    }

    // Show toast helper
    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}