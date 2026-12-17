import { useEffect, useState } from "react";
import { formatPrice, basketTotal, filterFabric } from "./utils";

export function FabricCard({ fabric, onAdd, onDelete }) {
    const outOfStock = fabric.inStock === false;

    return (
        <li className="card rounded-lg p-4 shadow bg-white flex flex-col justify-between">
            <div>
                <h3 className="text-lg font-semibold">{fabric.name}</h3>
                <p>{formatPrice(fabric.price)}</p>
                <span>{fabric.status}</span>
                {outOfStock && <span>Sold out</span>}
            </div>
            <div className="mt-4 flex items-center justify-between">
                <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onAdd(fabric)}
                >
                    Add to basket
                </button>
                <button
                    type="button"
                    aria-label={"Delete " + fabric.name}
                    onClick={() => onDelete(fabric)}
                >
                    ✕
                </button>
            </div>
        </li>
    );
}

export default function App({ api }) {
    const [fabric, setFabric] = useState([]);
    const [basket, setBasket] = useState([]);
    const [search, setSearch] = useState("");
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            setError("");
            try {
                const data = await api.getFabric();
                if (active) {
                    setFabric(data);
                }
            } catch (err) {
                if (active) {
                    setError("Could not load fabrics");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }
        load();
        return () => {
            active = false;
        };
    }, [api]);

    function addToBasket(item) {
        if (item.inStock === false) return;
        setBasket((prev) => {
            const existing = prev.find((line) => line.fabric._id === item._id);
            if (existing) {
                return prev.map((line) =>
                    line.fabric._id === item._id
                        ? { ...line, yards: line.yards + 1 }
                        : line
                );
            }
            return [...prev, { fabric: item, yards: 1 }];
        });
    }

    function clearBasket() {
        setBasket([]);
    }

    async function addFabric(event) {
        event.preventDefault();
        const trimmedName = name.trim();
        if (!trimmedName) return;

        const created = await api.addFabric({
            name: trimmedName,
            price: Number(price),
        });
        setFabric((prev) => [created, ...prev]);
        setName("");
        setPrice("");
    }

    async function deleteFabric(item) {
        await api.removeFabric(item._id);
        setFabric((prev) => prev.filter((f) => f._id !== item._id));
        setBasket((prev) => prev.filter((line) => line.fabric._id !== item._id));
    }

    const visible = filterFabric(fabric, search);

    return (
        <div className="max-w-6xl mx-auto p-4 space-y-6">
            <h1>Kumasi Fabric Market</h1>

            <form onSubmit={addFabric}>
                <label htmlFor="fabric-name">Fabric name</label>
                <input
                    id="fabric-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
                <label htmlFor="fabric-price">Price</label>
                <input
                    id="fabric-price"
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                />
                <button type="submit">Add fabric</button>
            </form>

            <div>
                <label htmlFor="search">Search fabrics</label>
                <input
                    id="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {error && <div role="alert">{error}</div>}
            {loading && <p>Loading...</p>}

            {!loading && !error && visible.length === 0 ? (
                <p>No fabrics match your search.</p>
            ) : (
                <ul id="fabric" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {visible.map((item) => (
                        <FabricCard
                            key={item._id}
                            fabric={item}
                            onAdd={addToBasket}
                            onDelete={deleteFabric}
                        />
                    ))}
                </ul>
            )}

            <section id="basket">
                <h2>Your basket</h2>
                {basket.length === 0 ? (
                    <p>Your basket is empty.</p>
                ) : (
                    <ul>
                        {basket.map((line) => (
                            <li key={line.fabric._id}>
                                {line.fabric.name} x {line.yards} yd
                            </li>
                        ))}
                    </ul>
                )}
                <p>Total: {formatPrice(basketTotal(basket))}</p>
                <button type="button" onClick={clearBasket}>
                    Clear basket
                </button>
            </section>
        </div>
    );
}
