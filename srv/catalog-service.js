const cds = require('@sap/cds');

module.exports = cds.service.impl(async function () {

    const sf = await cds.connect.to('cust_TestUser');

    this.on('READ', 'Users', async (req) => {
        try {
            console.log("FINAL QUERY:", JSON.stringify(req.query));
            const result = await sf.run(req.query);
            console.log("SF RESULT:", result);
            return result;
        } catch (error) {
            //console.error("SF ERROR:", error);
            //return [];
            if (err.statusCode === 404) {
                return []; // avoid crash after create
            }
            throw err;
        }
    });
    this.before('CREATE', 'Users', (req) => {
        const email = req.data.cust_mailid;

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            req.error(400, "Invalid email format");
        }

        const phone = req.data.cust_phone;

        const phoneRegex = /^[0-9]{10}$/;

        if (!phoneRegex.test(phone)) {
            req.error(400, "Invalid phone number");
        }
    });
    // CREATE → UPSERT
    this.on('CREATE', 'Users', async (req) => {

        const sf = await cds.connect.to('cust_TestUser');

        const dateObj = new Date(req.data.effectiveStartDate);

        const payload = {
            __metadata: { uri: 'cust_TestUser' },
            externalCode: req.data.externalCode,
            effectiveStartDate: `/Date(${new Date(req.data.effectiveStartDate).getTime()})/`,//`/Date(${dateObj.getTime()})/`,
            cust_username: req.data.cust_username,
            cust_mailid: req.data.cust_mailid,
            cust_phone: req.data.cust_phone
        };

        const result = await sf.send({
            method: "POST",
            path: "/upsert",
            data: [payload]
        });

        console.log("SF CREATE RESULT:", result);

        //  RETURN CLEAN DATA WITH KEYS (VERY IMPORTANT)
        return req.data;
    });
    
    this.on('DELETE', 'Users', async (req) => {
        return await sf.run(req.query);
    });

    this.on('UPDATE', 'Users', async (req) => {
        try {

            const data = req.data;

            //  Convert date to SF format
            const date = new Date(data.effectiveStartDate);
            const sfDate = `/Date(${date.getTime()})/`;

            const payload = {
                __metadata: {
                    uri: "cust_TestUser"
                },
                externalCode: data.externalCode,
                effectiveStartDate: sfDate,
                cust_username: data.cust_username,
                cust_mailid: data.cust_mailid,
                cust_phone: data.cust_phone
            };

            console.log("FINAL UPSERT PAYLOAD:", payload);

            const result = await sf.send({
                method: 'POST',
                path: '/upsert',
                data: payload
            });

            console.log("SF UPSERT RESULT:", result);

            return result;

        } catch (error) {
            console.error("SF UPSERT ERROR:", error);
            return req.reject(500, "Update failed");
        }
    });



});