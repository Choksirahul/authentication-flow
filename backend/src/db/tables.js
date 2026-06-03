const { createJsonTable } = require("./jsonTable");

module.exports = {
  dummyDataTable: createJsonTable("dummyData"),
  transferCodesTable: createJsonTable("transferCodes"),
  usersTable: createJsonTable("users"),
};
