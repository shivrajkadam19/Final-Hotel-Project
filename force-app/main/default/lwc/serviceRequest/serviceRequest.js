import { LightningElement, track, wire } from 'lwc';
import getServiceRequestsForUser from '@salesforce/apex/ServiceRequestController.getServiceRequestsForUser';
import getCompletedRequestsNeedingRating from '@salesforce/apex/ServiceRequestController.getCompletedRequestsNeedingRating';
import { refreshApex } from '@salesforce/apex';
import RatingModal from 'c/ratingModal';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class ServiceRequestParent extends LightningElement {
    @track pendingRequests = [];
    @track allRequests = [];
    wiredPending;
    wiredAll;

    columns = [
        { label: 'Request Name', fieldName: 'Name', type: 'text' },
        { label: 'Request Type', fieldName: 'Request_Type__c', type: 'text' },
        { label: 'Description', fieldName: 'Description__c', type: 'text' },
        { label: 'Status', fieldName: 'Status__c', type: 'text' }
    ];

    get hasAllRequests() {
        return this.allRequests && this.allRequests.length > 0;
    }

    get hasPendingRequests() {
        return this.pendingRequests && this.pendingRequests.length > 0;
    }

    @wire(getCompletedRequestsNeedingRating)
    wiredPendingRequests(result) {
        this.wiredPending = result;
        const { data, error } = result;
        if (data) {
            this.pendingRequests = [...data];
        } else if (error) {
            this.pendingRequests = [];
            this.showToast('Error', error.body?.message || 'Failed to fetch pending requests', 'error');
        }
    }

    @wire(getServiceRequestsForUser)
    wiredAllRequests(result) {
        this.wiredAll = result;
        const { data, error } = result;
        if (data) {
            this.allRequests = [...data];
        } else if (error) {
            this.allRequests = [];
            this.showToast('Error', error.body?.message || 'Failed to fetch all requests', 'error');
        }
    }

    async handleOpenRatingModal(event) {
        const recordId = event.target.dataset.id;
        const recordName = event.target.dataset.name;

        try {
            const result = await RatingModal.open({
                size: 'small',
                recordId,
                recordName
            });

            if (result?.status === 'submitted') {
                this.showToast('Thank You!', `You rated ${result.rating} stars for ${result.recordName}.`, 'success');

                await refreshApex(this.wiredPending);
                await refreshApex(this.wiredAll);
            }
        } catch (err) {
            console.error(err);
            this.showToast('Error', 'Something went wrong while opening rating modal', 'error');
        }
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}