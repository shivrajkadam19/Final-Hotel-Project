import { LightningElement, track } from 'lwc';
import guest1 from '@salesforce/resourceUrl/profileImg';
import guest2 from '@salesforce/resourceUrl/profileImg';
import guest3 from '@salesforce/resourceUrl/profileImg';

export default class TestimonialCarousel extends LightningElement {
    @track currentIndex = 0;
    intervalId;

    testimonials = [
        { id: 0, name: 'John Doe', feedback: 'Amazing stay! The staff was very friendly and helpful.', image: guest1 },
        { id: 1, name: 'Jane Smith', feedback: 'Beautiful hotel with great amenities. Highly recommend!', image: guest2 },
        { id: 2, name: 'Michael Lee', feedback: 'Clean rooms and excellent service. Will come back soon.', image: guest3 }
    ];

    get currentTestimonial() {
        return this.testimonials[this.currentIndex];
    }

    get dotList() {
        return this.testimonials.map((t, index) => ({
            id: index,
            className: index === this.currentIndex ? 'dot active' : 'dot'
        }));
    }

    nextTestimonial() {
        this.currentIndex = (this.currentIndex + 1) % this.testimonials.length;
    }

    prevTestimonial() {
        this.currentIndex = (this.currentIndex - 1 + this.testimonials.length) % this.testimonials.length;
    }

    handleDotClick(event) {
        this.currentIndex = Number(event.target.dataset.index);
    }

    startAutoScroll() {
        clearInterval(this.intervalId);
        this.intervalId = setInterval(() => {
            this.nextTestimonial();
        }, 4000);
    }

    pauseAutoScroll() {
        clearInterval(this.intervalId);
    }

    connectedCallback() {
        this.startAutoScroll();
    }

    disconnectedCallback() {
        clearInterval(this.intervalId);
    }
}