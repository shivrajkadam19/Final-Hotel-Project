trigger caseTrigger on Case (after insert) {
    if (Trigger.isAfter && Trigger.isInsert) {
        List<Task> tasksToInsert = new List<Task>();

        for (Case c : Trigger.new) {
        
            if (c.Type == 'Complaint' && c.Reason == 'Complaint') {
                Task t = new Task(
                    OwnerId = '005gK000005vZnlQAE',         // Assign to case owner (can be Hotel Manager’s UserId)
                    WhatId = c.Id,
                    Status = 'Not Started',
                    Subject = c.Subject,
                    Priority = 'High',
                    Description = c.Description,
                    WhoId = c.ContactId,
                    ActivityDate = System.Today() + 3                   
                );
                tasksToInsert.add(t);
            }
        }

        if (!tasksToInsert.isEmpty()) {
            insert tasksToInsert;
        }
    }
}