public with sharing class StaffController {

    @AuraEnabled(cacheable = true)
    public static List<Service_Request__c> getOpenServiceRequests() {
        return ServiceRequestService.getOpenServiceRequests();
    }

    @AuraEnabled
    public static Service_Request__c acceptServiceRequest(Id requestId) {
        return ServiceRequestService.acceptServiceRequest(requestId);
    }

    @AuraEnabled(cacheable = true)
    public static List<Staff_Assignment__c> getAcceptedServices() {
        return ServiceRequestService.getAcceptedServices();
    }

    @AuraEnabled
    public static void completeServiceRequest(Id requestId) {
        ServiceRequestService.completeServiceRequest(requestId);
    }
}