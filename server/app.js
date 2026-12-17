import express from "express";
import cors from "cors";

// The Express app. The Fabric model is passed in, so the tests can give it a fake one.
export function createApp(Fabric, { clientUrl } = {}) {
    const app = express();

    app.use(cors(clientUrl ? { origin: clientUrl } : undefined));
    app.use(express.json());

    app.get("/health", (req, res) => {
        res.json({ status: "ok" });
    });

    // GET /api/fabrics?status=imported&inStock=true   newest first
    app.get("/api/fabrics", async (req, res, next) => {
        try {
            const filter = {};
            if (req.query.status) {
                filter.status = req.query.status;
            }
            if (req.query.inStock !== undefined) {
                filter.inStock = req.query.inStock === "true";
            }

            const fabrics = await Fabric.find(filter).sort({ createdAt: -1 });
            res.json(fabrics);
        } catch (error) {
            next(error);
        }
    });

    app.get("/api/fabrics/:id", async (req, res, next) => {
        try {
            const fabric = await Fabric.findById(req.params.id);
            if (!fabric) {
                return res.status(404).json({ error: "Fabric not found" });
            }
            res.json(fabric);
        } catch (error) {
            next(error);
        }
    });

    // Only name, price, status and inStock may be set by the client
    app.post("/api/fabrics", async (req, res, next) => {
        try {
            const { name, price, status, inStock } = req.body;
            const payload = {};
            if (name !== undefined) payload.name = name;
            if (price !== undefined) payload.price = price;
            if (status !== undefined) payload.status = status;
            if (inStock !== undefined) payload.inStock = inStock;

            const fabric = await Fabric.create(payload);
            res.status(201).json(fabric);
        } catch (error) {
            next(error);
        }
    });

    // PATCH /api/fabrics/:id/stock   body: { inStock: false }
    app.patch("/api/fabrics/:id/stock", async (req, res, next) => {
        try {
            const fabric = await Fabric.findByIdAndUpdate(
                req.params.id,
                { inStock: req.body.inStock },
                { new: true, runValidators: true }
            );
            if (!fabric) {
                return res.status(404).json({ error: "Fabric not found" });
            }
            res.json(fabric);
        } catch (error) {
            next(error);
        }
    });

    app.delete("/api/fabrics/:id", async (req, res, next) => {
        try {
            const fabric = await Fabric.findByIdAndDelete(req.params.id);
            if (!fabric) {
                return res.status(404).json({ error: "Fabric not found" });
            }
            res.status(204).send();
        } catch (error) {
            next(error);
        }
    });

    // 404 handler for unknown routes
    app.use((req, res) => {
        res.status(404).json({ error: "Route not found" });
    });

    // Central error-handling middleware
    app.use((err, req, res, next) => {
        if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
            return res.status(400).json({ error: "Invalid JSON" });
        }
        if (err.name === "CastError") {
            return res.status(400).json({ error: "Invalid id" });
        }
        if (err.name === "ValidationError") {
            return res.status(400).json({ error: err.message });
        }
        res.status(500).json({ error: "Server error" });
    });

    return app;
}
