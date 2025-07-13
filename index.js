require('dotenv').config();
const express = require('express');
const app = express();
const { MongoClient, ServerApiVersion } = require('mongodb');
const cors = require('cors');
const port = process.env.PORT || 3000;
const { ObjectId } = require('mongodb');
// middleware
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('ReviewHub server is running!');
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.gle9ffl.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        await client.connect();
        const db = client.db("reviewHub");
        const serviceCollection = db.collection("services");

        app.get('/services', async (req, res) => {
            try {
                const services = await serviceCollection.find().toArray();
                res.send(services);
                console.log(services)
            } catch (error) {
                console.error('Failed to fetch services:', error);
                res.status(500).send({ message: 'Server error while fetching services' });
            }
        });
        app.get('/services/:id', async (req, res) => {
            const id = req.params.id;
            try {
                const service = await serviceCollection.findOne({ _id: new ObjectId(id) });
                if (!service) {
                    return res.status(404).send({ error: 'Service not found' });
                }
                res.send(service);
            } catch (error) {
                console.error('Failed to fetch service by ID:', error);
                res.status(500).send({ error: 'Server error while fetching service' });
            }
        });
        app.post('/services', async (req, res) => {
            try {
                const newService = req.body;
                const result = await serviceCollection.insertOne(newService);
                res.send({ insertedId: result.insertedId });
            } catch (error) {
                console.error(error);
                res.status(500).send({ error: 'Failed to add service' });
            }
        });
        // new my service
        app.get('/my-services', async (req, res) => {
            const email = req.query.email;
            const services = await serviceCollection.find({ userEmail: email }).toArray();
            res.send(services);
        });

        // PATCH to update service
        app.patch('/services/:id', async (req, res) => {
            const id = req.params.id;
            const updates = req.body;
            const result = await serviceCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: updates }
            );
            res.send(result);
        });

        // DELETE service
        app.delete('/services/:id', async (req, res) => {
            const id = req.params.id;
            const result = await serviceCollection.deleteOne({ _id: new ObjectId(id) });
            res.send(result);
        });

        app.get('/services', async (req, res) => {
            const services = await serviceCollection.find().toArray();
            res.send(services);
        });

        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // await client.close();
    }
}

run().catch(console.dir);
