using { cust_TestUser as external } from './external/cust_TestUser';

service CatalogService {
    entity Users as projection on external.cust_TestUser;  // ✅ clean name
}

/*using { cust_TestUser as external } from './external/cust_TestUser';

service CatalogService {

    @readonly
    entity cust_TestUser as
        projection on external.cust_TestUser {
            key effectiveStartDate,
            key externalCode,
                cust_mailid,
                cust_userid,
                cust_username,
                externalName,
                cust_dob,
                cust_phone
        };

}*/