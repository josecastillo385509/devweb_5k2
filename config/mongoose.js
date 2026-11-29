const config = require('config');
const mongoose = require('mongoose');

function connectMongo() {
    const uri = config.get('mongodb://localhost:27017/stride-co-mongo-1'); // Ip y nombre
    return mongoose.connect(uri);
}

module.exports = connectMongo;
