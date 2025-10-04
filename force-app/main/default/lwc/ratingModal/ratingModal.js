import { api, track } from 'lwc';
import LightningModal from 'lightning/modal';
import updateRating from '@salesforce/apex/ServiceRequestController.updateRating';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class RatingModal extends LightningModal {
    @api recordId;
    @api recordName;
    @track selectedRating = 0;
    @track feedback = '';

    get stars() {
        return [1, 2, 3, 4, 5].map((num) => ({
            value: num,
            icon: num <= this.selectedRating ? 'utility:favorite' : 'utility:favorite_alt',
            className: num <= this.selectedRating ? 'star filled' : 'star'
        }));
    }

    handleStarClick(event) {
        this.selectedRating = parseInt(event.currentTarget.dataset.value, 10);
    }

    handleFeedbackChange(event) {
        this.feedback = event.target.value;
    }

    async handleSubmit() {
        // Frontend validation before hitting Apex
        if (!this.recordId) {
            this.showToast('Error', 'Record Id missing', 'error');
            return;
        }
        if (!this.selectedRating) {
            this.showToast('Validation', 'Please select a rating', 'warning');
            return;
        }
        if (!this.feedback.trim()) {
            this.showToast('Validation', 'Feedback is required', 'warning');
            return;
        }

        try {
            await updateRating({
                requestId: this.recordId,
                rating: this.selectedRating,
                feedback: this.feedback
            });

            this.showToast('Saved', `Rating saved for ${this.recordName}`, 'success');

            this.close({
                status: 'submitted',
                rating: this.selectedRating,
                recordId: this.recordId,
                recordName: this.recordName
            });
        } catch (err) {
            console.error(err);
            this.showToast('Error', err.body?.message || 'Failed to save rating', 'error');
        }
    }

    handleCancel() {
        this.close();
    }

    showToast(title, message, variant = 'info') {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}