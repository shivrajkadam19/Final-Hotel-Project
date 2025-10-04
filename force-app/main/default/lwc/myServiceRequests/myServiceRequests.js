import { LightningElement, track, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

import getAcceptedServices from '@salesforce/apex/StaffController.getAcceptedServices';
import completeServiceRequest from '@salesforce/apex/StaffController.completeServiceRequest';

const columns = [
    { label: 'Request Id', fieldName: 'name' },
    { label: 'Description', fieldName: 'description' },
    { label: 'Room', fieldName: 'room' },
    { label: 'Priority', fieldName: 'priority' },
    { label: 'Request Type', fieldName: 'requestType' },
    { label: 'Requested Date', fieldName: 'requestedDate', type: 'date-local' },
    {
        type: 'button',
        fixedWidth: 140,
        typeAttributes: { label: 'Mark Complete', name: 'complete', variant: 'success' }
    }
];

export default class MyServiceRequests extends LightningElement {
    @track requests = [];
    @track error;
    wiredAssignmentsResult;

    columns = columns;

    // Fetch current staff member's requests
    @wire(getAcceptedServices)
    wiredAssignments(result) {
        this.wiredAssignmentsResult = result;
        const { data, error } = result;

        if (data) {
            this.requests = data.map(assignment => ({
                id: assignment.Service_Request__r.Id,
                name: assignment.Service_Request__r.Name,
                description: assignment.Service_Request__r.Description__c,
                room: assignment.Service_Request__r.Room__r ? assignment.Service_Request__r.Room__r.Name : '',
                priority: assignment.Service_Request__r.Priority__c,
                requestType: assignment.Service_Request__r.Request_Type__c,
                requestedDate: assignment.Service_Request__r.Requested_Date__c,
                status: assignment.Service_Request__r.Status__c
            }));
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.requests = [];
        }
    }

    connectedCallback() {
        refreshApex(this.wiredAssignmentsResult);
    }

    // Handle row actions
    async handleRowAction(event) {
        const action = event.detail.action.name;
        const row = event.detail.row;

        if (action === 'complete') {
            await this.handleComplete(row.id);
        }
    }

    async handleComplete(requestId) {
        try {
            await completeServiceRequest({ requestId });
            this.showToast('Success', 'Service Request marked as Completed.', 'success');
            await refreshApex(this.wiredAssignmentsResult);
        } catch (error) {
            this.showToast('Error', error.body?.message || 'Error completing request', 'error');
        }
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}