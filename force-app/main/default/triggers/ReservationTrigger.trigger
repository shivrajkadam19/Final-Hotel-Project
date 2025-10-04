trigger ReservationTrigger on Reservation__c (after update) {
    if (Trigger.isAfter && Trigger.isUpdate) {

        // Collect contact Ids for reservations that were just confirmed
        Set<Id> contactIds = new Set<Id>();
        Map<Id, Reservation__c> confirmedReservations = new Map<Id, Reservation__c>();

        for (Reservation__c res : Trigger.new) {
            Reservation__c oldRes = Trigger.oldMap.get(res.Id);

            if (res.Status__c == 'Confirmed' && oldRes.Status__c != 'Confirmed' && res.Primary_Contact__c != null) {
                contactIds.add(res.Primary_Contact__c);
                confirmedReservations.put(res.Primary_Contact__c, res);
            }
        }

        if (!contactIds.isEmpty()) {
            // Fetch contacts in one SOQL query
            Map<Id, Contact> contactsMap = new Map<Id, Contact>(
                [SELECT Id, Name, Email 
                 FROM Contact 
                 WHERE Id IN :contactIds]
            );

            List<Messaging.SingleEmailMessage> mails = new List<Messaging.SingleEmailMessage>();

            for (Id contactId : confirmedReservations.keySet()) {
                Contact c = contactsMap.get(contactId);
                Reservation__c res = confirmedReservations.get(contactId);

                if (c != null && c.Email != null) {
                    Messaging.SingleEmailMessage mail = new Messaging.SingleEmailMessage();
                    mail.setToAddresses(new String[]{c.Email});
                    mail.setSubject('Reservation Confirmation - ' + res.Name);

                    // Format body with schema fields
                    String body = 'Hello ' + c.Name + ',\n\n' +
                                  'Your reservation has been confirmed successfully.\n\n' +
                                  'Reservation Details:\n' +
                                  'Reservation Number: ' + res.Name + '\n' +
                                  'Check-In Date: ' + res.Check_In_Date__c + '\n' +
                                  'Check-Out Date: ' + res.Check_Out_Date__c + '\n' +
                                  'Number of Guests: ' + res.Number_of_Guests__c + '\n' +
                                  'Number of Nights: ' + res.Number_of_Nights__c + '\n' +
                                  'Total Amount: $' + res.Total_Amount__c + '\n' +
                                  'Advance Payment: $' + res.Advance_Payment__c + '\n' +
                                  'Payment Status: ' + res.Payment_Status__c + '\n\n' +
                                  'Thank you for choosing us!\n' +
                                  '-- Team Reservation';

                    mail.setPlainTextBody(body);
                    mails.add(mail);
                }
            }

            if (!mails.isEmpty()) {
                Messaging.sendEmail(mails);
            }
        }
    }
}