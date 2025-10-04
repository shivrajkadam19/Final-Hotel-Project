import { LightningElement, api, wire } from 'lwc';
import { CurrentPageReference } from 'lightning/navigation';

export default class ReservationBillLauncher extends LightningElement {
    @api recordId;
    isCommunity = false;

    @wire(CurrentPageReference)
    getStateParameters(currentPageReference) {
        if (currentPageReference) {
            const state = currentPageReference.state || {};
            if (!this.recordId && state.id) {
                this.recordId = state.id;
                this.isCommunity = true;
            }
        }
    }

    handleOpenPdf() {
        if (!this.recordId) {
            alert('Reservation recordId not found');
            return;
        }

        const baseUrl = window.location.origin;
        let url;

        if (this.isCommunity) {
            // Community context
            url = `https://orgfarm-e9b74d2df4-dev-ed.develop.my.salesforce-sites.com/ReservationBillPdf?id=${this.recordId}`;
        } else {
            // Internal Salesforce context
            url = `${baseUrl}/apex/ReservationBillPdf?id=${this.recordId}`;
        }

        window.open(url, '_blank');
    }
}