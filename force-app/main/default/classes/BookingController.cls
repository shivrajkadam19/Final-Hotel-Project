public with sharing class BookingController {
   
    @AuraEnabled
    public static Id createBooking(
        Date checkInDate,
        Date checkOutDate,
        Integer numberOfGuests,
        List<Id> roomIds
    ) {
        return BookingService.createBooking(checkInDate, checkOutDate, numberOfGuests,roomIds);
    }

    @AuraEnabled(cacheable=true)
    public static List<Reservation__c> getBookingsForUser() {
        return BookingService.getBookingsForUser();
    }

    @AuraEnabled
    public static void cancelBooking(Id reservationId,String cancellationReason) {
        BookingService.cancelBooking(reservationId,cancellationReason);
    }

    @AuraEnabled(cacheable=true)
    public static Integer getPastBookingCount(){
        return BookingService.getPastBookingCount();
    }

    @AuraEnabled(cacheable=true)
    public static Integer getUpcommingBookingCount(){
        return BookingService.getUpcommingBookingCount();
    }

    @AuraEnabled(cacheable=true)
    public static List<Reservation_Line_Item__c> getRoomsForReservation(Id reservationId) {
        return BookingService.getRoomsForReservation(reservationId);
    }
    
    @AuraEnabled(cacheable=true)
    public static List<Room__c> getAvailableRooms(){
        return BookingService.getAvailableRooms();
    }
    @AuraEnabled(cacheable=true)
    public static Reservation__c getBookingById(Id reservationId){
        return BookingService.getBookingById(reservationId);
    }

    @AuraEnabled(cacheable=true)
    public static Reservation__c getRecentBooking(){
        return BookingService.getRecentBooking();
    }

    @AuraEnabled
    public static void updateBookingStatusToCheckIn(Id reservationId){
        BookingService.updateBookingStatusToCheckIn(reservationId);
    }

    @AuraEnabled
    public static void updateBookingStatusToCheckOut(Id reservationId){
        BookingService.updateBookingStatusToCheckOut(reservationId);
    }

    @AuraEnabled
    public static void updateBookingStatusToPaid(Id reservationId){
        BookingService.updateBookingStatusToPaid(reservationId);
    }
}