import { LightningElement, track, wire } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

import getPastBookingCount from '@salesforce/apex/BookingController.getPastBookingCount';
import getUpcommingBookingCount from '@salesforce/apex/BookingController.getUpcommingBookingCount';
import getProfile from '@salesforce/apex/ProfileController.getProfile';
import getClosedRequestsCount from '@salesforce/apex/ServiceRequestController.getClosedRequestsCount';
import getOpenRequestsCount from '@salesforce/apex/ServiceRequestController.getOpenRequestsCount';
import getRecentBooking from '@salesforce/apex/BookingController.getRecentBooking';
import complaintModal from 'c/complaintModal';
import cancelBookingModal from 'c/cancelBookingModal';

export default class Dashboard extends NavigationMixin(LightningElement) {
    @track past;
    @track upcoming;
    @track name;
    @track email;
    @track phone;
    @track close;
    @track open;
    @track recentBooking;

    wiredRecentBookingResult;
    wiredPastResult;
    wiredUpcomingResult;
    wiredClosedResult;
    wiredOpenResult;

    @wire(getRecentBooking)
    wiredGetRecentBooking(result) {
        this.wiredRecentBookingResult = result;
        const { data, error } = result;
        if (data) {
            this.recentBooking = data;
        } else if (error) {
            this.recentBooking = null;
        }
    }

    @wire(getPastBookingCount)
    wiredPastBookingCount(result) {
        this.wiredPastResult = result;
        const { data, error } = result;
        if (data !== undefined) {
            this.past = data;
        } else if (error) {
            this.past = undefined;
            console.error(error);
        }
    }

    @wire(getUpcommingBookingCount)
    wiredUpcommingBookingCount(result) {
        this.wiredUpcomingResult = result;
        const { data, error } = result;
        if (data !== undefined) {
            this.upcoming = data;
        } else if (error) {
            this.upcoming = undefined;
            console.error(error);
        }
    }

    @wire(getProfile)
    wiredProfile({ error, data }) {
        if (data) {
            this.name = data.Name;
            this.email = data.Email;
            this.phone = data.Phone;
        } else if (error) {
            this.showToast('Error', 'Failed to load profile data', 'error');
        }
    }


    @wire(getClosedRequestsCount)
    wiredClosedRequestsCount(result) {
        this.wiredClosedResult = result;
        const { data, error } = result;
        if (data !== undefined) {
            this.close = data;
        } else if (error) {
            this.close = undefined;
            console.error(error);
        }
    }


    @wire(getOpenRequestsCount)
    wiredOpenRequestsCount(result) {
        this.wiredOpenResult = result;
        const { data, error } = result;
        if (data !== undefined) {
            this.open = data;
        } else if (error) {
            this.open = undefined;
            console.error(error);
        }
    }

    async openCancelBookingModal(event) {
        const bookingId = event.target.dataset.id;
        const bookingName = event.target.dataset.name;

        const result = await cancelBookingModal.open({
            size: 'small',
            description: 'Cancel booking',
            bookingId,
            bookingName
        });

        if (result?.status === 'success') {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: `Booking ${bookingName} cancelled successfully.`,
                    variant: 'success'
                })
            );

            // 🔄 Refresh everything after cancellation
            await Promise.all([
                refreshApex(this.wiredRecentBookingResult),
                refreshApex(this.wiredPastResult),
                refreshApex(this.wiredUpcomingResult),
                refreshApex(this.wiredClosedResult),
                refreshApex(this.wiredOpenResult)
            ]);
        }
        else if (result?.status === 'error') {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error',
                    message: result.message,
                    variant: 'error'
                })
            );
        }
    }

    async openComplaintModal() {
        const result = await complaintModal.open({ size: 'small' });
        if (result === 'submitted') {
            console.log('Complaint was submitted');
        }
    }

    handleNavigate(event) {
        const pageName = event.target.dataset.page;
        this[NavigationMixin.Navigate]({
            type: 'comm__namedPage',
            attributes: { pageName }
        });
    }

    navigateToRecentBookingDetail = (event) => {
        this[NavigationMixin.Navigate]({
            type: 'comm__namedPage',
            attributes: { name: 'bookingDetails__c' },
            state: {
                id: event.target.dataset.id,
                name: event.target.dataset.name
            }
        });
    }

    showToast(message) {
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Error',
                message,
                variant: 'error'
            })
        );
    }
}