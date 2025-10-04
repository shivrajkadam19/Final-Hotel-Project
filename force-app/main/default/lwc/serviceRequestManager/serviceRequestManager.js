import { LightningElement, track, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

import getOpenServiceRequests from '@salesforce/apex/StaffController.getOpenServiceRequests';
import acceptServiceRequest from '@salesforce/apex/StaffController.acceptServiceRequest';

const columns = [
    { label: 'Request Id', fieldName: 'name' },
    { label: 'Description', fieldName: 'description' },
    { label: 'Room', fieldName: 'room' },
    { label: 'Priority', fieldName: 'priority' },
    { label: 'Request Type', fieldName: 'requestType' },
    { label: 'Requested Date', fieldName: 'requestedDate', type: 'date-local' },
    {
        type: 'button',
        fixedWidth: 120,
        typeAttributes: { label: 'Accept', name: 'accept', variant: 'brand' }
    }
];


export default class ServiceRequestManager extends LightningElement {
    @track requests = [];
    @track error;
    wiredRequestsResult;

    columns = columns;

    // Fetch only Open requests
    @wire(getOpenServiceRequests)
    wiredRequests(result) {
        this.wiredRequestsResult = result;
        const { data, error } = result;

        if (data) {
            this.requests = data.map(req => ({
                id: req.Id,
                name: req.Name,
                description: req.Description__c,
                room: req.Room__r ? req.Room__r.Name : '',
                priority: req.Priority__c,
                requestType: req.Request_Type__c,
                requestedDate: req.Requested_Date__c
            }));
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.requests = [];
        }
    }

    // Handle row button actions
    async handleRowAction(event) {
        const action = event.detail.action.name;
        const row = event.detail.row;

        if (action === 'accept') {
            await this.handleAccept(row.id);
        }
    }

    async handleAccept(requestId) {
        try {
            await acceptServiceRequest({ requestId });
            this.showToast('Success', 'Request accepted and assigned to you.', 'success');
            await refreshApex(this.wiredRequestsResult);
        } catch (error) {
            this.showToast('Error', error.body?.message || 'Error accepting request', 'error');
        }
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}