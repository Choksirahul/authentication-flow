const { createJsonTable } = require("./jsonTable");

module.exports = {
  dummyDataTable: createJsonTable("dummyData"),
  usersTable: createJsonTable("users"),
};
