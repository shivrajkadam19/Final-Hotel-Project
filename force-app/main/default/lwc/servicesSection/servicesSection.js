import { LightningElement, track } from 'lwc';

export default class ServicesSection extends LightningElement {
    @track services = [
        { id: 1, name: 'Sustainable Stays', description: 'Hotel Sustainability Basics verified. Read more.' },
        { id: 2, name: 'Breakfast buffet', description: 'Start your day with a delicious buffet.' },
        { id: 3, name: 'Early check-in', description: 'Upon prior request and subject to availability.' },
        { id: 4, name: 'Outdoor pool', description: 'Relax at our outdoor pool area.' },
        { id: 5, name: 'Fitness center', description: 'Stay active with our fitness center.' },
        { id: 6, name: 'Accessibility', description: 'Accessibility features available.' },
        { id: 7, name: 'Airport shuttle', description: 'Convenient shuttle service to airport.' },
        { id: 8, name: 'Car rental', description: 'On-site car rental service.' },
        { id: 9, name: 'Free Wi-Fi', description: 'Complimentary internet throughout the hotel.' },
        { id: 10, name: 'Laundry service', description: 'Dry cleaning and laundry available.' },
        { id: 11, name: 'Pet-friendly', description: 'Pets are welcome in select rooms.' },
        { id: 12, name: 'Meeting facilities', description: 'Hybrid conference and meeting spaces.' }
    ];
}