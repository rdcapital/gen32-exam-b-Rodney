// Talks to the back end. baseUrl is the address of the server.
export function createApi(baseUrl) {
    async function request(path, options) {
        const response = await fetch(baseUrl + path, options);

        if (!response.ok) {
            let message = "Request failed";
            try {
                const body = await response.json();
                if (body && body.error) {
                    message = body.error;
                }
            } catch (_) {}
            throw new Error(message);
        }

        if (response.status === 204) {
            return null;
        }

        return response.json();
    }

    return {
        getFabric: () => request("/api/fabrics"),
        addFabric: (data) =>
            request("/api/fabrics", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            }),
        removeFabric: (id) => request("/api/fabrics/" + id, { method: "DELETE" }),
    };
}
