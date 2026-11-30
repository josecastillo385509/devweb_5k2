function create(req, res) {
  res.status(201).json({
    message: req.__('variants.created'),
    data: {},
  });
}

function list(req, res) {
  res.status(200).json({
    message: req.__('variants.list'),
    data: [],
  });
}

function find(req, res) {
  if (req.params.id === '999') {
    return res.status(404).json({
      message: req.__('variants.notFound'),
    });
  }
  return res.status(200).json({
    message: req.__('variants.find'),
    data: {},
  });
}

function update(req, res) {
  if (req.params.id === '999') {
    return res.status(404).json({
      message: req.__('variants.notFound'),
    });
  }
  return res.status(200).json({
    message: req.__('variants.updated'),
    data: {},
  });
}

function destroy(req, res) {
  if (req.params.id === '999') {
    return res.status(404).json({
      message: req.__('variants.notFound'),
    });
  }
  return res.status(200).json({
    message: req.__('variants.deleted'),
    data: {},
  });
}

module.exports = { create, list, find, update, destroy };
