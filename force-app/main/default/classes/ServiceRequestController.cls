public with sharing class ServiceRequestController {
    @AuraEnabled
    public static Id createServiceRequest(Id reservationId, Id roomId, String requestType, String priority, String description){
        return ServiceRequestService.createServiceRequest(reservationId,roomId,requestType,priority,description);
    }

    @AuraEnabled(cacheable=true)
    public static Integer getOpenRequestsCount(){
        return ServiceRequestService.getOpenRequestsCount();
    }

    @AuraEnabled(cacheable=true)
    public static Integer getClosedRequestsCount(){
        return ServiceRequestService.getClosedRequestsCount();
    }

    @AuraEnabled(cacheable=true)
    public static List<Service_Request__c> getRequestsforReservation(Id reservationId){
        return ServiceRequestService.getRequestsforReservation(reservationId);
    }

    @AuraEnabled(cacheable=true)
    public static List<Service_Request__c> getServiceRequestsForUser(){
        return ServiceRequestService.getServiceRequestsForUser();
    }

    @AuraEnabled
    public static Boolean updateRating(Id requestId, Integer rating, String feedback){
        return ServiceRequestService.updateRating(requestId,rating,feedback);
    }

    @AuraEnabled(cacheable=true)
    public static List<Service_Request__c> getCompletedRequestsNeedingRating(){
        return ServiceRequestService.getCompletedRequestsNeedingRating();
    }

}