require('dotenv').config();
const express = require('express');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
var admin = require("firebase-admin");

var serviceAccount = require("./service_key.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const verifyFirebaseToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).send({ message: 'Unauthorized' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = await admin.auth().verifyIdToken(token);
        req.user = decoded;
        next();
    } catch (err) {
        console.error(err);
        res.status(403).send({ message: 'Forbidden' });
    }
};

app.get('/', (req, res) => {
    res.send('ReviewHub server is running!');
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});




// MongoDB connection
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.gle9ffl.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    },
});

async function run() {
    try {
        // await client.connect();

        const db = client.db("reviewHub");
        const serviceCollection = db.collection("services");
        const reviewCollection = db.collection("reviews");

        app.get('/services', async (req, res) => {
            try {
                const services = await serviceCollection.find().toArray();
                res.send(services);
            } catch (error) {
                res.status(500).send({ message: 'Failed to fetch services' });
            }
        });

        app.get('/services/:id', async (req, res) => {
            const id = req.params.id;
            try {
                const service = await serviceCollection.findOne({ _id: new ObjectId(id) });
                if (!service) return res.status(404).send({ error: 'Service not found' });
                res.send(service);
            } catch (error) {
                res.status(500).send({ error: 'Server error while fetching service' });
            }
        });

        app.post('/services', async (req, res) => {
            try {
                const newService = req.body;
                const result = await serviceCollection.insertOne(newService);
                res.send({ insertedId: result.insertedId });
            } catch (error) {
                res.status(500).send({ error: 'Failed to add service' });
            }
        });

        app.get('/my-services', verifyFirebaseToken, async (req, res) => {
            const email = req.query.email;
            try {
                const services = await serviceCollection.find({ userEmail: email }).toArray();
                res.send(services);
            } catch {
                res.status(500).send({ error: 'Failed to fetch user services' });
            }
        });

        app.get('/services', async (req, res) => {
            try {
                const limit = parseInt(req.query.limit) || 0;
                let cursor = serviceCollection.find();

                if (limit > 0) {
                    cursor = cursor.limit(limit);
                }

                const services = await cursor.toArray();
                res.send(services);
            } catch (error) {
                res.status(500).send({ message: 'Failed to fetch services' });
            }
        });

        app.patch('/services/:id', verifyFirebaseToken, async (req, res) => {
            const id = req.params.id;
            const updates = req.body;
            try {
                const result = await serviceCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: updates }
                );
                res.send(result);
            } catch {
                res.status(500).send({ error: 'Failed to update service' });
            }
        });

        app.delete('/services/:id', verifyFirebaseToken, async (req, res) => {
            const id = req.params.id;
            try {
                const result = await serviceCollection.deleteOne({ _id: new ObjectId(id) });
                res.send(result);
            } catch {
                res.status(500).send({ error: 'Failed to delete service' });
            }
        });

        // Get reviews for a service
        app.get('/reviews/:serviceId', verifyFirebaseToken, async (req, res) => {
            const serviceId = req.params.serviceId;
            try {
                const reviews = await reviewCollection
                    .find({ serviceId })
                    .sort({ date: -1 })
                    .toArray();
                res.send(reviews);
            } catch {
                res.status(500).send({ message: 'Failed to fetch reviews' });
            }
        });

        // Get reviews by user
        app.get('/user-reviews', verifyFirebaseToken, async (req, res) => {
            const email = req.query.email;
            try {
                const userReviews = await reviewCollection
                    .find({ userEmail: email })
                    .sort({ date: -1 })
                    .toArray();
                res.send(userReviews);
            } catch {
                res.status(500).send({ message: 'Failed to fetch user reviews' });
            }
        });

        // Post a review
        app.post('/reviews', async (req, res) => {
            const review = req.body;
            try {
                const result = await reviewCollection.insertOne(review);
                res.send({ insertedId: result.insertedId });
            } catch {
                res.status(500).send({ message: 'Failed to post review' });
            }
        });

        // Update a review
        app.patch('/reviews/:id', async (req, res) => {
            const id = req.params.id;
            const updates = req.body;
            try {
                const result = await reviewCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: updates }
                );
                res.send(result);
            } catch {
                res.status(500).send({ message: 'Failed to update review' });
            }
        });

        // Delete a review
        app.delete('/reviews/:id', async (req, res) => {
            const id = req.params.id;
            try {
                const result = await reviewCollection.deleteOne({ _id: new ObjectId(id) });
                res.send(result);
            } catch {
                res.status(500).send({ message: 'Failed to delete review' });
            }
        });

        // await client.db("admin").command({ ping: 1 });
        console.log("Connected to MongoDB!");

    } finally {
        // await client.close(); 
    }
}

run().catch(console.dir);
