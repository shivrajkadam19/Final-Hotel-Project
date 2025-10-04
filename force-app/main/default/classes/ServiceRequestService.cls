public with sharing class ServiceRequestService {
    // Customer (Guest) creates request
    
    public static Id createServiceRequest(
        Id reservationId, 
        Id roomId, 
        String requestType, 
        String priority, 
        String description
    ) {
        Contact currentContact = UserSessionUtil.getCurrentContact();
        if (currentContact == null) {
            throw new AuraHandledException('No contact found for current user.');
        }

        Service_Request__c req = new Service_Request__c(
            Reservation__c    = reservationId,
            Room__c           = roomId,
            Request_Type__c   = requestType,
            Priority__c       = priority,
            Description__c    = description,
            Status__c         = 'Open',
            Guest__c          = currentContact.Id,
            Requested_Date__c = System.now()
        );
        
        try {
            insert req;
        } catch (DmlException e) {
            throw new AuraHandledException('Unable to create Service Request: ' + e.getMessage());
        }
        
        return req.Id;
    }

    public static List<Service_Request__c> getServiceRequests() {
        try{
            return [
            SELECT Id, Name, Description__c, Room__r.Name, Priority__c, 
                   Request_Type__c, Status__c, Requested_Date__c
            FROM Service_Request__c
            ORDER BY CreatedDate DESC
        ];
        }catch(Exception e){
            throw new AuraHandledException(e.getMessage());
        }
    }

    public static Id updateServiceRequestStatus(Id requestId, String newStatus) {
        Service_Request__c req = [SELECT Id, Status__c FROM Service_Request__c WHERE Id = :requestId LIMIT 1];
        req.Status__c = newStatus;
        update req;
        return req.Id;
    }

    public static Integer getOpenRequestsCount() {
        try {
            Integer results = [
                SELECT COUNT()
                FROM Service_Request__c
                WHERE Status__c IN ('In Progress','Open')
                AND Guest__c = :UserSessionUtil.getCurrentContact().Id 
            ];
            return results;
        } catch (Exception e) {
            System.debug('Error in getOpenRequestsCount: ' + e.getMessage());
            return 0;
        }
    }

    public static Integer getClosedRequestsCount() {
        try {
            Integer results = [
                SELECT COUNT()
                FROM Service_Request__c
                WHERE Status__c IN ('Completed','Cancelled')
                AND Guest__c = :UserSessionUtil.getCurrentContact().Id
            ];
            return results;
        } catch (Exception e) {
            System.debug('Error in getClosedRequestsCount: ' + e.getMessage());
            return 0;
        }
    }

    public static List<Service_Request__c> getRequestsforReservation(Id reservationId) {
        if (reservationId == null || String.isBlank(String.valueOf(reservationId))) {
            throw new AuraHandledException('Reservation Id cannot be null or empty.');
        }

        try {
            List<Service_Request__c> requests = [
                SELECT Id, Name, Request_Type__c, Description__c, Status__c,
                    Requested_Date__c, Room__r.Name
                FROM Service_Request__c
                WHERE Reservation__c = :reservationId
                ORDER BY Requested_Date__c DESC

            ];
            System.debug('Fetched service requests: ' + requests);
            return requests;
        } catch (Exception e) {
            System.debug('Error in getRequestsforReservation: ' + e.getMessage());
            return new List<Service_Request__c>();
        }
    }


    public static List<Service_Request__c> getOpenServiceRequests() {
        return [
            SELECT Id, Name, Description__c, Room__r.Name, Priority__c,
                   Request_Type__c, Status__c, Requested_Date__c
            FROM Service_Request__c
            WHERE Status__c = 'Open'
            ORDER BY CreatedDate ASC
        ];
    }

    public static Service_Request__c acceptServiceRequest(Id requestId) {
        // Get current user
        Id currentUserId = UserInfo.getUserId();

        // Fetch request
        Service_Request__c req = [
            SELECT Id, Status__c
            FROM Service_Request__c
            WHERE Id = :requestId
            LIMIT 1
        ];

        // Update status
        req.Status__c = 'In Progress';
        update req;

        // Create Staff Assignment record
        Staff_Assignment__c assignment = new Staff_Assignment__c(
            Service_Request__c = req.Id,
            Staff__c = currentUserId
        );
        insert assignment;
        return req;
    }

    public static List<Staff_Assignment__c> getAcceptedServices() {
        Id userId = UserInfo.getUserId();

        return [
            SELECT Id,
                   Service_Request__r.Id,
                   Service_Request__r.Name,
                   Service_Request__r.Description__c,
                   Service_Request__r.Priority__c,
                   Service_Request__r.Request_Type__c,
                   Service_Request__r.Requested_Date__c,
                   Service_Request__r.Room__r.Name,
                   Service_Request__r.Status__c
            FROM Staff_Assignment__c
            WHERE Staff__c = :userId
            AND Service_Request__r.Status__c = 'In Progress'
            ORDER BY Service_Request__r.Requested_Date__c DESC
        ];
    }

    public static void completeServiceRequest(Id requestId) {
        if (requestId == null) {
            throw new AuraHandledException('Invalid request Id');
        }

        Service_Request__c req = [
            SELECT Id, Status__c
            FROM Service_Request__c
            WHERE Id = :requestId
            LIMIT 1
        ];

        if (req.Status__c != 'In Progress') {
            throw new AuraHandledException('Only In Progress requests can be completed.');
        }

        req.Status__c = 'Completed';
        update req;
    }

    @AuraEnabled(cacheable=true)
    public static List<Service_Request__c> getServiceRequestsForUser() {
        Contact currentContact = UserSessionUtil.getCurrentContact();
        return [
            SELECT Id, Name, Request_Type__c, Description__c, Status__c,
                   Reservation__c, Room__c, Feedback__c, Rating__c, Requested_Date__c
            FROM Service_Request__c
            WHERE Guest__c = :currentContact.Id
            ORDER BY CreatedDate DESC
        ];
    }

    public static List<Service_Request__c> getCompletedRequestsNeedingRating() {
        Contact currentContact = UserSessionUtil.getCurrentContact();
        return [
            SELECT Id, Name, Request_Type__c, Description__c, Status__c,
                   Reservation__c, Room__c
            FROM Service_Request__c
            WHERE Guest__c = :currentContact.Id
              AND Status__c = 'Completed'
              AND (Rating__c = null OR Feedback__c = null)
            ORDER BY CreatedDate DESC
        ];
    }

    public static Boolean updateRating(Id requestId, Integer rating, String feedback) {
        try {
            Service_Request__c sr = [SELECT Id, Rating__c, Feedback__c FROM Service_Request__c WHERE Id = :requestId LIMIT 1];
            sr.Rating__c = rating;
            sr.Feedback__c = feedback;
            update sr;
            return true;
        } catch(Exception e) {
            throw new AuraHandledException('Error updating rating: ' + e.getMessage());
        }
    }
}