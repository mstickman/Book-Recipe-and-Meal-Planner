function loadItem(find) {
  return async (req, res, next) => {
    const item = await find(req.params.id);
    req.item = item;
    res.locals.item = item;
    next();
  };
}

module.exports = loadItem;