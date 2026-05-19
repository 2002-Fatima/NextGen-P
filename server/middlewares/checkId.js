import mongoose from 'mongoose';

const checkId = (req, res, next) => {
  const idsToCheck = ['id', 'productId', 'reviewId'];

  for (let param of idsToCheck) {
    if (req.params[param] && !mongoose.Types.ObjectId.isValid(req.params[param])) {
      return res.status(400).json({ error: `Invalid ObjectId: ${param}` });
    }
  }

  next();
};

export default checkId;

