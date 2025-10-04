public with sharing class BookingService {
    // reservation create karna hai 
    // reservation line item create karna hai 
    // room availability status update karna hai
    public static Id createBooking(
        Date checkInDate,
        Date checkOutDate,
        Integer numberOfGuests,
        List<Id> roomIds
    ) {
        if (checkInDate == null || checkOutDate == null) {
            throw new AuraHandledException('Check-In and Check-Out dates are required.');
        }
        if (checkOutDate <= checkInDate) {
            throw new AuraHandledException('Check-Out Date must be after Check-In Date.');
        }
        if (roomIds == null || roomIds.isEmpty()) {
            throw new AuraHandledException('At least one room must be selected.');
        }

        try {
            Reservation__c reservation = new Reservation__c();
            reservation.Check_In_Date__c = checkInDate;
            reservation.Check_Out_Date__c = checkOutDate;
            reservation.Number_of_Guests__c = numberOfGuests;
            reservation.Status__c = 'Requested';
            reservation.Payment_Status__c = 'Pending';

            Contact c = UserSessionUtil.getCurrentContact();
            if (c != null) {
                reservation.Primary_Contact__c = c.Id;
            }

            insert reservation;

            Integer nights = checkOutDate.daysBetween(checkInDate);

            List<Reservation_Line_Item__c> lineItems = new List<Reservation_Line_Item__c>();
            List<Room__c> roomsToUpdate = new List<Room__c>();

            List<Room__c> selectedRooms = [
                SELECT Id, Price_per_Night__c, Availability_Status__c
                FROM Room__c
                WHERE Id IN :roomIds
            ];

            for (Room__c room : selectedRooms) {
                Reservation_Line_Item__c line = new Reservation_Line_Item__c();
                line.Reservation__c = reservation.Id;
                line.Room__c = room.Id;
                line.Price_per_Night__c = room.Price_per_Night__c;
                // this is because it gives me value in negative format
                line.Number_of_Nights__c = -1 * (nights);
                lineItems.add(line);

                room.Availability_Status__c = 'Occupied';
                roomsToUpdate.add(room);
            }

            insert lineItems;
            update roomsToUpdate;

            return reservation.Id;

        } catch (Exception e) {
            throw new AuraHandledException('Error creating booking: ' + e.getMessage());
        }
    }

    public static List<Reservation__c> getBookingsForUser() {

        List<Reservation__c> reservations = new List<Reservation__c>();

        try {

            Contact currentContact = UserSessionUtil.getCurrentContact();

            if (currentContact == null || currentContact.Id == null) {
                return reservations; // Return empty list
            }

            reservations = [
                SELECT Id, Name, Check_In_Date__c, Check_Out_Date__c, Status__c, 
                Payment_Status__c, Number_of_Guests__c
                FROM Reservation__c
                WHERE Primary_Contact__c = :currentContact.Id
                ORDER BY CreatedDate DESC
            ];

            System.debug('Reservations fetched: ' + reservations.size());
            return reservations;

        } catch (Exception e) {
            System.debug('Message: ' + e.getMessage());
            return new List<Reservation__c>();
        }
    }


    public static Id cancelBooking(Id reservationId, String cancellationReason) {
        if (reservationId == null) {
            throw new AuraHandledException('Reservation Id cannot be null');
        }

        try {
            Reservation__c res = [
                SELECT Id, Status__c, Cancellation_Reason__c
                FROM Reservation__c 
                WHERE Id = :reservationId
                LIMIT 1
            ];

            if (res.Status__c == 'Cancelled') {
                throw new AuraHandledException('Reservation already cancelled.');
            }

            res.Status__c = 'Cancelled';
            res.Cancellation_Reason__c = cancellationReason;

            List<Reservation_Line_Item__c> lineItems = [
                SELECT Id, Room__c
                FROM Reservation_Line_Item__c
                WHERE Reservation__c = :reservationId
                AND Room__c != null
            ];

            Set<Id> roomIds = new Set<Id>();
            for (Reservation_Line_Item__c li : lineItems) {
                roomIds.add(li.Room__c);
            }

            if (!roomIds.isEmpty()) {
                List<Room__c> rooms = [
                    SELECT Id, Availability_Status__c
                    FROM Room__c
                    WHERE Id IN :roomIds
                ];
                for (Room__c room : rooms) {
                    room.Availability_Status__c = 'Available';
                }
                update rooms;
            }

            update res;

            return res.Id;
        }
        catch (Exception e) {
            throw new AuraHandledException('Error cancelling booking: ' + e.getMessage());
        }
    }

    public static Integer getPastBookingCount() {
        try {
            Integer results = [
                SELECT COUNT()
                FROM Reservation__c
                WHERE Status__c = 'Checked-Out' and
                Primary_Contact__c = :UserSessionUtil.getCurrentContact().Id 
            ];
            return results;
        } catch (Exception e) {
            System.debug('Error in getPastBookingCount: ' + e.getMessage());
            return 0;
        }
    }

    public static Integer getUpcommingBookingCount() {
        try {
            Integer results = [
                SELECT COUNT()
                FROM Reservation__c
                WHERE Status__c IN ('Requested','Confirmed') and
                Primary_Contact__c = :UserSessionUtil.getCurrentContact().Id 
            ];
            return results;
        } catch (Exception e) {
            System.debug('Error in getUpcommingBookingCount: ' + e.getMessage());
            return 0;
        }
    }

    public static Reservation__c getRecentBooking() {
        try {
            List<Reservation__c> results = [
                SELECT Id, Name, Check_In_Date__c, Check_Out_Date__c
                FROM Reservation__c
                WHERE Status__c IN ('Requested','Confirmed') and
                Primary_Contact__c = :UserSessionUtil.getCurrentContact().Id
                ORDER BY CreatedDate DESC
                LIMIT 1 
            ];
            if(results.isEmpty()){
                return null;
            }
            return results[0];
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }
    // bookingd details page ke liye table me use hoga to list
    public static List<Reservation_Line_Item__c> getRoomsForReservation(Id reservationId) {
        
        if (reservationId == null || String.isBlank(String.valueOf(reservationId))) {
            throw new AuraHandledException('Reservation Id cannot be null or empty.');
        }

        try {
            List<Reservation_Line_Item__c> rooms = [
                SELECT Id,
                    Name,
                    Reservation__c,
                    Price_per_Night__c,
                    Number_of_Nights__c,
                    Line_Total__c,
                    Room__r.Name,
                    Room__r.Room_Type__c,
                    Room__r.Capacity__c,
                    Room__r.Room_Number__c
                FROM Reservation_Line_Item__c
                WHERE Reservation__c = :reservationId
            ];
            System.debug(rooms);
            return rooms;

        } catch (Exception e) {
            throw new AuraHandledException('Error while fetching rooms: ' + e.getMessage());
        }
    }
    // bookingd details page ke liye 
    public static Reservation__c getBookingById(Id reservationId) {

        if (reservationId == null) {
            throw new AuraHandledException('Reservation Id cannot be null.');
        }
        try {
            Reservation__c reservation = [
                SELECT Id,
                       Name,
                       Check_In_Date__c,
                       Check_Out_Date__c,
                       Status__c,
                       Payment_Status__c,
                       Number_of_Guests__c,
                       Number_of_Nights__c,
                       Advance_Payment__c,
                       Total_Amount__c,
                       Cancellation_Reason__c
                FROM Reservation__c
                WHERE Id = :reservationId
                LIMIT 1
            ];
            return reservation;
        } catch (Exception e) {
            System.debug('Error in getBookingById: ' + e.getMessage());
            throw new AuraHandledException('Unable to fetch reservation.');
        }
    }

    public static Id confirmBooking(Id reservationId) {
        if (reservationId == null) {
            throw new AuraHandledException('Reservation Id cannot be null');
        }

        try {
        
            Reservation__c reservation = [
                SELECT Id, Status__c 
                FROM Reservation__c 
                WHERE Id = :reservationId
            ];

            reservation.Status__c = 'Confirmed';
            update reservation;

            return reservation.Id;
        } 
        catch (Exception e) {

            throw new AuraHandledException(e.getMessage());
        }
    }

    public static List<Room__c> getAvailableRooms() {
        try {
        
            List<Room__c> rooms = [
                SELECT Id,
                    Name,
                    Room_Number__c,
                    Room_Type__c,
                    Capacity__c,
                    Price_per_Night__c,
                    Amenities__c,
                    Availability_Status__c,
                    Bed_Type__c,
                    Cleaning_Status__c
                FROM Room__c
                WHERE Availability_Status__c = 'Available'
                ORDER BY Room_Number__c
            ];

            return rooms;

        } catch (Exception e) {
            throw new AuraHandledException('Unable to fetch rooms. ' + e.getMessage());
        }
    }

    public static void updateBookingStatusToCheckIn(Id reservationId) {
        Reservation__c res = [
            SELECT Id, Status__c
            FROM Reservation__c
            WHERE Id = :reservationId
            LIMIT 1
        ];
        res.Status__c = 'Checked-In';
        update res;
    }

    public static void updateBookingStatusToCheckOut(Id reservationId) {
        Reservation__c res = [
            SELECT Id, Status__c
            FROM Reservation__c
            WHERE Id = :reservationId
            LIMIT 1
        ];
        List<Room__c> rooms = [
            SELECT Id, Availability_Status__c
            FROM Room__c
            WHERE (
                Id IN (
                    SELECT Room__c 
                    FROM Reservation_Line_Item__c 
                    WHERE Reservation__c = :reservationId
                    ) 
                AND Availability_Status__c = 'Occupied'
            )
        ];
        for(Room__c r:rooms){
            r.Availability_Status__c = 'Available';
        }
        update rooms;
        
        res.Status__c = 'Checked-Out';
        update res;
    }

    public static void updateBookingStatusToPaid(Id reservationId) {
        try{
            Reservation__c res = [
                SELECT Id, Payment_Status__c
                FROM Reservation__c
                WHERE Id = :reservationId
                LIMIT 1
            ];
            res.Payment_Status__c = 'Paid';
            update res;
        }catch(Exception e){
            throw new AuraHandledException(e.getMessage());
        }
        
    }


    public static List<Reservation__c> getPendingBookings() {
        return [
            SELECT Id, Name, Status__c, Check_In_Date__c
            FROM Reservation__c
            WHERE Status__c = 'Requested'
            ORDER BY CreatedDate DESC
        ];
    }
}