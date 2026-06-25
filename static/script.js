function validateAndSearch() {

    const input = document.getElementById("ticker");

    const ticker = input.value.trim();

    if (ticker === "") {

        alert("Please fill out this field");

        input.focus();

        return;
    }

    searchStock();
}


function searchStock() {

    const ticker =
        document.getElementById("ticker").value.trim();

    document.getElementById("errorMessage").innerHTML = "";

    document.getElementById("cacheMessage").innerHTML = "";

    fetch(`/stock/${encodeURIComponent(ticker)}`)

        .then(async response => {

            const cacheStatus =
                response.headers.get("X-Cache");

            const data = await response.json();

            if (!response.ok || data.error) {

                throw new Error(
                    data.error || "Invalid ticker"
                );
            }

            document
                .getElementById("tabs")
                .classList.remove("hidden");

            if (cacheStatus === "HIT") {

                document.getElementById(
                    "cacheMessage"
                ).innerHTML = "Served from cache";

            } else {

                document.getElementById(
                    "cacheMessage"
                ).innerHTML = "Fetched from Tiingo API";
            }

            loadCompanyTab(data.company);

            loadStockTab(data.stock);

            openTab("companyTab");
        })

        .catch(() => {

            document
                .getElementById("tabs")
                .classList.add("hidden");

            document.getElementById(
                "companyTab"
            ).innerHTML = "";

            document.getElementById(
                "stockTab"
            ).innerHTML = "";

            document.getElementById(
                "historyTab"
            ).innerHTML = "";

            document.getElementById(
                "errorMessage"
            ).innerHTML =
                "Error: No record has been found, please enter a valid symbol.";
        });
}


function loadCompanyTab(company) {

    document.getElementById("companyTab").innerHTML = `
        <table>

            <tr>
                <th>Company Name</th>
                <td>${company.name || "N/A"}</td>
            </tr>

            <tr>
                <th>Stock Ticker Symbol</th>
                <td>${company.ticker || "N/A"}</td>
            </tr>

            <tr>
                <th>Exchange Code</th>
                <td>${company.exchangeCode || "N/A"}</td>
            </tr>

            <tr>
                <th>Company Start Date</th>
                <td>${company.startDate || "N/A"}</td>
            </tr>

            <tr>
                <th>Description</th>
                <td>${company.description || "N/A"}</td>
            </tr>

        </table>
    `;
}


function loadStockTab(stock) {

    const lastPrice =
        stock.last !== null &&
        stock.last !== undefined
            ? stock.last
            : stock.tngoLast;

    const prevClose = stock.prevClose;

    const change = lastPrice - prevClose;

    const changePercent =
        (change / prevClose) * 100;

    const arrow =
        change >= 0 ? "▲" : "▼";

    const color =
        change >= 0 ? "green" : "red";

    const tradingDay =
        stock.timestamp
            ? stock.timestamp.substring(0, 10)
            : "N/A";

    document.getElementById("stockTab").innerHTML = `
        <table>

            <tr>
                <th>Stock Ticker Symbol</th>
                <td>${stock.ticker || "N/A"}</td>
            </tr>

            <tr>
                <th>Trading Day</th>
                <td>${tradingDay}</td>
            </tr>

            <tr>
                <th>Previous Closing Price</th>
                <td>${prevClose ?? "N/A"}</td>
            </tr>

            <tr>
                <th>Opening Price</th>
                <td>${stock.open ?? "N/A"}</td>
            </tr>

            <tr>
                <th>High Price</th>
                <td>${stock.high ?? "N/A"}</td>
            </tr>

            <tr>
                <th>Low Price</th>
                <td>${stock.low ?? "N/A"}</td>
            </tr>

            <tr>
                <th>Last Price</th>
                <td>${lastPrice ?? "N/A"}</td>
            </tr>

            <tr>
                <th>Change</th>

                <td style="color:${color}; font-weight:bold;">
                    ${change.toFixed(2)} ${arrow}
                </td>
            </tr>

            <tr>
                <th>Change Percent</th>

                <td style="color:${color}; font-weight:bold;">
                    ${changePercent.toFixed(2)}% ${arrow}
                </td>
            </tr>

            <tr>
                <th>Number of Shares Traded</th>
                <td>${stock.volume ?? "N/A"}</td>
            </tr>

        </table>
    `;
}


function loadHistory() {

    fetch("/history")

        .then(response => response.json())

        .then(data => {

            let html = `
                <table>

                    <tr>
                        <th>Ticker</th>
                        <th>Timestamp</th>
                    </tr>
            `;

            data.forEach(row => {

                html += `
                    <tr>
                        <td>${row.ticker}</td>
                        <td>${row.timestamp}</td>
                    </tr>
                `;
            });

            html += "</table>";

            document.getElementById(
                "historyTab"
            ).innerHTML = html;
        });
}


function openTab(tabId) {

    document.querySelectorAll(
        ".tab-content"
    ).forEach(tab => {

        tab.classList.add("hidden");
    });

    document.querySelectorAll(
        ".tab-button"
    ).forEach(button => {

        button.classList.remove("active");
    });

    document
        .getElementById(tabId)
        .classList.remove("hidden");

    if (tabId === "companyTab") {

        document.querySelectorAll(
            ".tab-button"
        )[0].classList.add("active");

    } else if (tabId === "stockTab") {

        document.querySelectorAll(
            ".tab-button"
        )[1].classList.add("active");

    } else if (tabId === "historyTab") {

        document.querySelectorAll(
            ".tab-button"
        )[2].classList.add("active");
    }
}


function clearResults() {

    document.getElementById("ticker").value = "";

    document.getElementById(
        "errorMessage"
    ).innerHTML = "";

    document.getElementById(
        "cacheMessage"
    ).innerHTML = "";

    document.getElementById(
        "tabs"
    ).classList.add("hidden");

    document.getElementById(
        "companyTab"
    ).innerHTML = "";

    document.getElementById(
        "stockTab"
    ).innerHTML = "";

    document.getElementById(
        "historyTab"
    ).innerHTML = "";
}
