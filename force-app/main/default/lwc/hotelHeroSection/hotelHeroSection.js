import { LightningElement, track } from 'lwc';
import image1 from "@salesforce/resourceUrl/image1";
import image2 from "@salesforce/resourceUrl/image2";
import image3 from "@salesforce/resourceUrl/image3";
import image4 from "@salesforce/resourceUrl/image4";

export default class HotelHeroSection extends LightningElement {
    @track currentIndex = 0; 
    intervalId;    

    // Array of images
    images = [image1, image2, image3, image4];

    // Return current image to display
    get currentImage() {
        return this.images[this.currentIndex];
    }

    // Generate dot indicators
    get dotList() {
        return this.images.map((_, index) => ({
            index,
            className: 'carousel-dot ' + (index === this.currentIndex ? 'active' : '')
        }));
    }

    // Navigate to next image
    nextImage() {
        this.currentIndex = (this.currentIndex + 1) % this.images.length;
    }

    // Navigate to previous image
    prevImage() {
        this.currentIndex = (this.currentIndex - 1 + this.images.length) % this.images.length;
    }

    // Handle dot click
    handleDotClick(event) {
        this.currentIndex = Number(event.currentTarget.dataset.index);
    }

    // Start auto-scroll
    startAutoScroll() {
        // Clear any existing interval
        clearInterval(this.intervalId);

        this.intervalId = setInterval(() => {
            this.nextImage();
        }, 2000); // 2 seconds
    }

    // Pause auto-scroll (on hover)
    pauseAutoScroll() {
        clearInterval(this.intervalId);
    }

    // Lifecycle hooks
    connectedCallback() {
        this.startAutoScroll();
    }

    disconnectedCallback() {
        clearInterval(this.intervalId);
    }
}