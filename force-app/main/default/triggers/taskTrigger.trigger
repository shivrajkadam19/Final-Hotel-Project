trigger taskTrigger on Task (after update) {

    Map<Id, List<Task>> contactTasksMap = new Map<Id, List<Task>>();
    
    Set<Id> caseIds = new Set<Id>();
    
    for(Task t : Trigger.new){
        Task oldTask = Trigger.oldMap.get(t.Id);

        // Only consider tasks that were just marked as Completed
        if(oldTask.Status != 'Completed' && t.Status == 'Completed' && t.WhatId != null){
            caseIds.add(t.WhatId);
        }
    }

    if(caseIds.isEmpty()) return;

    Map<Id, Case> complaintCases = new Map<Id, Case>(
        [SELECT Id, Type, ContactId, CaseNumber, Subject 
         FROM Case 
         WHERE Id IN :caseIds AND Type = 'Complaint']
    );

    if(complaintCases.isEmpty()) return;

    // Prepare emails
    List<Messaging.SingleEmailMessage> emailsToSend = new List<Messaging.SingleEmailMessage>();

    for(Task t : Trigger.new){
        Task oldTask = Trigger.oldMap.get(t.Id);

        if(oldTask.Status != 'Completed' && t.Status == 'Completed' && complaintCases.containsKey(t.WhatId)){
            Case c = complaintCases.get(t.WhatId);
            
            if(c.ContactId != null){
                Contact contact = [SELECT Id, Name, Email FROM Contact WHERE Id = :c.ContactId LIMIT 1];
                if(contact.Email != null){
                    Messaging.SingleEmailMessage mail = new Messaging.SingleEmailMessage();
                    mail.setToAddresses(new String[] {contact.Email});
                    mail.setSubject('Your Complaint has been Resolved');
                    mail.setPlainTextBody(
                        'Hello ' + contact.Name + ',\n\n' +
                        'Your complaint (Case Number: ' + c.CaseNumber + ', Subject: "' + c.Subject + '") has been reviewed and resolved by our manager.\n\n' +
                        'Thank you for your patience.\n\n' +
                        'Best regards,\nCustomer Support Team'
                    );
                    emailsToSend.add(mail);
                }
            }
        }
    }

    if(!emailsToSend.isEmpty()){
        Messaging.sendEmail(emailsToSend);
    }
}