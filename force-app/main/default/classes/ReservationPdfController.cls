public with sharing class ReservationPdfController {
    public Id recordId { get; private set; }
    public Reservation__c reservation { get; private set; }
    public List<Reservation_Line_Item__c> lineItems { get; private set; }

    public ReservationPdfController() {
        recordId = ApexPages.currentPage().getParameters().get('id');
        if (recordId != null) {
            reservation = [
                SELECT Id, Name, Advance_Payment__c, Cancellation_Reason__c,
                       Check_In_Date__c, Check_Out_Date__c, Number_of_Guests__c,
                       Number_of_Nights__c, Payment_Status__c, Status__c,
                       Total_Amount__c, Primary_Contact__r.Name, Owner.Name, CreatedDate
                FROM Reservation__c
                WHERE Id = :recordId
                LIMIT 1
            ];

            lineItems = [
                SELECT Id, Name, Line_Total__c, Number_of_Nights__c,
                       Price_per_Night__c, Room__r.Name
                FROM Reservation_Line_Item__c
                WHERE Reservation__c = :recordId
                ORDER BY Name
            ];
        }
    }
}