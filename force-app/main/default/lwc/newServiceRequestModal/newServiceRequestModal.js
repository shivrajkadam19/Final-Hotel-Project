import { LightningElement, track, api } from 'lwc';
import LightningModal from 'lightning/modal';
import createServiceRequest from '@salesforce/apex/ServiceRequestController.createServiceRequest';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class NewServiceRequestModal extends LightningModal {
    @track description;
    @track priority;
    @track requestType;
    @track selectedRoom;

    @api rooms;          // passed from parent
    @api reservationId;  // passed from parent

    // Generate combobox options for rooms
    get roomOptions() {
        if (!this.rooms) return [];
        return this.rooms.map(room => ({
            label: room.RoomName,   // show room number/name
            value: room.Room__c     // actual record Id
        }));
    }

    // ✅ Updated hardcoded picklist values

    get priorityOptions() {
        return [
            { label: 'Urgent', value: 'Urgent' },
            { label: 'High', value: 'High' },
            { label: 'Medium', value: 'Medium' },
            { label: 'Low', value: 'Low' }
        ];
    }

    get requestTypeOptions() {
        return [
            { label: 'Housekeeping', value: 'Housekeeping' },
            { label: 'Maintenance', value: 'Maintenance' },
            { label: 'Room Service', value: 'Room Service' },
            { label: 'Laundry', value: 'Laundry' },
            { label: 'Concierge', value: 'Concierge' }
        ];
    }

    // Handlers
    handleDescriptionChange(e) { this.description = e.target.value; }
    handlePriorityChange(e) { this.priority = e.detail.value; }
    handleRequestTypeChange(e) { this.requestType = e.detail.value; }
    handleRoomChange(e) { this.selectedRoom = e.detail.value; }

    handleClear() {
        this.description = null;
        this.priority = null;
        this.requestType = null;
        this.selectedRoom = null;
    }

    async handleSave() {
        try {
            const newId = await createServiceRequest({
                reservationId: this.reservationId,
                roomId: this.selectedRoom,
                requestType: this.requestType,
                priority: this.priority,
                description: this.description
            });

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'Service Request created successfully.',
                    variant: 'success'
                })
            );

            this.close({ status: 'success', serviceRequestId: newId });
        } catch (error) {
            console.error('Error creating Service Request:', error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error',
                    message: error.body?.message || 'Something went wrong',
                    variant: 'error'
                })
            );
        }
    }
}