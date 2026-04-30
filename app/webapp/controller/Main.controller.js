sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/m/MessageBox"
], function (Controller, MessageToast, MessageBox) {
  "use strict";

  return Controller.extend("sfapp.controller.Main", {
    onInit: function () {
      const oModel = new sap.ui.model.odata.v4.ODataModel({
        serviceUrl: "/odata/v4/catalog/"
      });

      this.getView().setModel(oModel);
    },
    onEmailChange: function (oEvent) {
      const value = oEvent.getParameter("value");
      const input = oEvent.getSource();

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!value) {
        input.setValueState("None");
        return;
      }

      if (!emailRegex.test(value)) {
        input.setValueState("Error");
        input.setValueStateText("Invalid email format");
      } else {
        input.setValueState("None");
      }
    },
    //delete
    onDelete: function (oEvent) {
      const oContext = oEvent.getSource().getBindingContext();

      sap.m.MessageBox.confirm("Are you sure you want to delete?", {
        onClose: (oAction) => {
          if (oAction === "OK") {
            oContext.delete()
              .then(() => sap.m.MessageToast.show("Deleted"))
              .catch(() => sap.m.MessageToast.show("Delete failed"));
          }
        }
      });
    },
    //update 
    onEdit: function (oEvent) {

      const oContext = oEvent.getSource().getBindingContext();
      const oData = oContext.getObject();

      // store original context 
      this._oEditContext = oContext;

      // create JSON model for dialog
      const oEditModel = new sap.ui.model.json.JSONModel(oData);
      this.getView().setModel(oEditModel, "editModel");

      //  reset validation states
      ["editEmailInput", "editPhoneInput"].forEach(id => {
        const oInput = this.byId(id);
        if (oInput) {
          oInput.setValueState("None");
          oInput.setValueStateText("");
        }
      });
      this.byId("editDialog").open();
    },

    onSave: async function () {

      const oEditData = this.getView().getModel("editModel").getData();

      const emailInput = this.byId("editEmailInput");
      const phoneInput = this.byId("editPhoneInput");

      const email = oEditData.cust_mailid;
      const phone = oEditData.cust_phone;

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const phoneRegex = /^[0-9]{10}$/;

      let isValid = true;

      //  Email validation
      if (!emailRegex.test(email)) {
        emailInput.setValueState("Error");
        emailInput.setValueStateText("Invalid email");
        isValid = false;
      } else {
        emailInput.setValueState("None");
      }

      //  Phone validation
      if (!phoneRegex.test(phone)) {
        phoneInput.setValueState("Error");
        phoneInput.setValueStateText("Invalid phone");
        isValid = false;
      } else {
        phoneInput.setValueState("None");
      }

      if (!isValid) {
        sap.m.MessageToast.show("Fix errors before saving");
        return;
      }
      try {
        // update only changed fields
        this._oEditContext.setProperty("cust_username", oEditData.cust_username);
        this._oEditContext.setProperty("cust_mailid", oEditData.cust_mailid);
        this._oEditContext.setProperty("cust_phone", oEditData.cust_phone);

        await this._oEditContext.getModel().submitBatch("$auto");

        sap.m.MessageToast.show("Updated successfully");

        this.byId("editDialog").close();

      } catch (err) {
        console.error(err);
        sap.m.MessageToast.show("Update failed");
      }
    },

    onCancel: function () {
      this._oEditContext = null; // cleanup
      this.byId("editDialog").close();
    },


    onOpenCreate: function () {

      // Create fresh model
      const oModel = new sap.ui.model.json.JSONModel({
        externalCode: "",
        effectiveStartDate: "",
        cust_username: "",
        cust_mailid: "",
        cust_phone: ""
      });

      this.getView().setModel(oModel, "createModel");

      //  Reset UI fields (important if bindings not refreshed instantly)
      this.byId("userIdInput").setValue("");
      this.byId("dateInput").setValue("");
      this.byId("usernameInput").setValue("");
      this.byId("emailInput").setValue("");
      this.byId("phoneInput").setValue("");

      // Reset validation states
      ["emailInput", "usernameInput", "phoneInput"].forEach(id => {
        const oInput = this.byId(id);
        if (oInput) {
          oInput.setValueState("None");
          oInput.setValueStateText("");
        }
      });
      this.byId("phoneInput").setValueState("None");
      //  Open dialog
      this.byId("createDialog").open();
    }, onPhoneChange: function (oEvent) {
      const value = oEvent.getParameter("value");
      const input = oEvent.getSource();

      //  Only digits, 10 length (India format)
      const phoneRegex = /^[0-9]{10}$/;

      if (!value) {
        input.setValueState("None");
        return;
      }

      if (!phoneRegex.test(value)) {
        input.setValueState("Error");
        input.setValueStateText("Enter valid 10-digit phone number");
      } else {
        input.setValueState("None");
      }
    },
    onCreate: function () {
      //--- validate mailid
      const emailInput = this.byId("emailInput");
      const email = emailInput.getValue();

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      // STOP if invalid
      if (!emailRegex.test(email)) {
        emailInput.setValueState("Error");
        emailInput.setValueStateText("Enter valid email");
        sap.m.MessageToast.show("Fix email before creating");
        return;
      }
      //----validation for phone no 
      const phoneInput = this.byId("phoneInput");
      const phone = phoneInput.getValue();

      const phoneRegex = /^[0-9]{10}$/;

      if (!phoneRegex.test(phone)) {
        phoneInput.setValueState("Error");
        phoneInput.setValueStateText("Enter valid 10-digit phone");
        sap.m.MessageToast.show("Fix phone number");
        return;
      }

      //-----------

      const oModel = this.getView().getModel();
      const oListBinding = oModel.bindList("/Users");

      // Get date and convert to SF format
      const sDate = this.byId("dateInput").getValue(); // YYYY-MM-DD
      const oDate = new Date(sDate);
      const sSFDate = `/Date(${oDate.getTime()})/`;

      const oData = {
        externalCode: this.byId("userIdInput").getValue(),
        effectiveStartDate: sDate,   // FIXED
        cust_username: this.byId("usernameInput").getValue(),
        cust_mailid: this.byId("emailInput").getValue(),
        cust_phone: this.byId("phoneInput").getValue()
      };

      const oContext = oListBinding.create(oData);

      oContext.created()
        .then(() => {
          sap.m.MessageToast.show("User created successfully");

          this.byId("createDialog").close();

          // Delay refresh (SF consistency issue)
          setTimeout(() => {
            this.byId("table").getBinding("items").refresh();
          }, 3000);
        })
        .catch((err) => {
          console.log("Create failed:", err);
          sap.m.MessageToast.show("Create failed");
        });
    },
    onCancelCreate: function () {
      this.byId("createDialog").close();
    }

  });
});