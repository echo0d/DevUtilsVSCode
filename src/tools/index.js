const { createRegistry } = require("./registry");
module.exports = createRegistry(
  [
    require("./categories/format"),
    require("./categories/convert"),
    require("./categories/inspect"),
    require("./categories/generate"),
    require("./categories/encode"),
  ],
  { profiles: require("./profiles") },
);
