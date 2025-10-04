public with sharing class FeedbackController {
    @AuraEnabled
    public static Id createComplaint(String subject, String description) {
        Case newCase = new Case(
            Origin = 'Web',
            Status = 'New',
            Priority = 'High',
            Subject = subject,
            Description = description,
            ContactId = UserSessionUtil.getCurrentContact().Id,
            Type = 'Complaint',
            Reason = 'Complaint'
        );

        insert newCase;
        return newCase.Id;
    }
}