import { track } from 'lwc';
import LightningModal from 'lightning/modal';
import createComplaint from '@salesforce/apex/FeedbackController.createComplaint';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class ComplaintModal extends LightningModal {
    @track subject = '';
    @track description = '';

    handleInputChange(event) {
        const field = event.target.dataset.field;
        this[field] = event.target.value;
    }

    handleClose() {
        this.close();
    }

    handleSubmit() {
        createComplaint({ subject: this.subject, description: this.description })
            .then(result => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Complaint Submitted',
                        message: 'Your complaint has been recorded. Case Id: ' + result,
                        variant: 'success',
                    })
                );
                this.close('submitted');
            })
            .catch(error => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Error',
                        message: error.body.message,
                        variant: 'error',
                    })
                );
            });
    }
}