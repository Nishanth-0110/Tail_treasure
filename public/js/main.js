document.addEventListener("DOMContentLoaded", () => {
  // Import Bootstrap
  const bootstrap = window.bootstrap;

  // Initialize tooltips
  var tooltipTriggerList = [].slice.call(
    document.querySelectorAll('[data-bs-toggle="tooltip"]')
  );
  var tooltipList = tooltipTriggerList.map(
    (tooltipTriggerEl) => new bootstrap.Tooltip(tooltipTriggerEl)
  );

  // Auto-dismiss alerts after 5 seconds
  setTimeout(() => {
    var alerts = document.querySelectorAll(".alert");
    alerts.forEach((alert) => {
      var bsAlert = new bootstrap.Alert(alert);
      bsAlert.close();
    });
  }, 5000);

  // Image preview for file inputs
  const fileInputs = document.querySelectorAll('input[type="file"]');
  fileInputs.forEach((input) => {
    input.addEventListener("change", function () {
      const previewId = this.dataset.preview;
      if (previewId) {
        const preview = document.getElementById(previewId);
        if (preview && this.files && this.files[0]) {
          const reader = new FileReader();
          reader.onload = (e) => {
            preview.src = e.target.result;
          };
          reader.readAsDataURL(this.files[0]);
        }
      }
    });
  });

  // Pet image gallery
  const thumbnails = document.querySelectorAll(".pet-thumbnail");
  thumbnails.forEach((thumbnail) => {
    thumbnail.addEventListener("click", function () {
      const mainImage = document.querySelector(".pet-detail-image");
      if (mainImage) {
        mainImage.src = this.src;
      }
    });
  });

  // Shopping cart functionality
  const addToCartButtons = document.querySelectorAll(".add-to-cart");
  addToCartButtons.forEach((button) => {
    button.addEventListener("click", function (e) {
      e.preventDefault();
      const productId = this.dataset.productId;
      const quantity =
        document.querySelector(`#quantity-${productId}`)?.value || 1;
      fetch("/cart/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId,
          quantity,
        }),
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.success) {
            const cartCount = document.getElementById("cart-count");
            if (cartCount) {
              cartCount.textContent = data.cartCount;
            }
            const toast = document.createElement("div");
            toast.className = "position-fixed bottom-0 end-0 p-3";
            toast.style.zIndex = "11";
            toast.innerHTML = `
              <div class="toast show" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="toast-header">
                  <strong class="me-auto">Success</strong>
                  <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
                <div class="toast-body">
                  Product added to cart successfully!
                </div>
              </div>
            `;
            document.body.appendChild(toast);
            setTimeout(() => {
              toast.remove();
            }, 3000);
            updateCartCount();
          }
        })
        .catch((error) => {
          console.error("Error adding to cart:", error);
        });
    });
  });

  // Quantity increment/decrement
  const decrementButtons = document.querySelectorAll(".quantity-decrement");
  const incrementButtons = document.querySelectorAll(".quantity-increment");
  decrementButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const input = this.nextElementSibling;
      const value = Number.parseInt(input.value);
      if (value > 1) {
        input.value = value - 1;
      }
    });
  });
  incrementButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const input = this.previousElementSibling;
      const value = Number.parseInt(input.value);
      input.value = value + 1;
    });
  });

  // Debug form submissions
  const forms = document.querySelectorAll("form");
  forms.forEach((form) => {
    form.addEventListener("submit", (e) => {
      console.log(`Form submitting to: ${form.action}`);
    });
  });

  const target = document.getElementById("featured-pets-xml");
  if (target) {
    loadAxios(() => {
      if (!window.axios) return;
      const axios = window.axios;
      axios
        .get("/pets/featured.xml", { headers: { Accept: "application/xml" } })
        .then((resp) => {
          const xmlText = typeof resp.data === "string" ? resp.data : "";
          const xmlDoc = new window.DOMParser().parseFromString(
            xmlText,
            "application/xml"
          );
          const nodes = xmlDoc.getElementsByTagName("pet");
          const list = document.createElement("ul");
          list.className = "list-unstyled mb-0";
          for (let i = 0; i < nodes.length; i++) {
            const name =
              nodes[i].getElementsByTagName("name")[0]?.textContent || "Pet";
            const li = document.createElement("li");
            li.textContent = name;
            list.appendChild(li);
          }
          target.innerHTML = "";
          target.appendChild(list);
        })
        .catch(() => {
          // Silent failure, placeholder stays empty
        });
    });
  }

  // Trigger product stock XHR only on product detail page; no effect elsewhere
  const detail = document.getElementById("product-detail");
  const productId = detail && detail.dataset ? detail.dataset.productId : null;
  if (productId) {
    refreshProductStockXML(productId).catch(() => {
      // Silent fail; keeps initial server-rendered badge
    });
  }
});

// Update cart count in navbar
function updateCartCount() {
  fetch("/cart/count")
    .then((response) => response.json())
    .then((data) => {
      const cartCountElement = document.querySelector(".cart-count");
      if (cartCountElement) {
        cartCountElement.textContent = data.count;
        if (data.count === 0) {
          cartCountElement.classList.add("d-none");
        } else {
          cartCountElement.classList.remove("d-none");
        }
      }
    })
    .catch((error) => console.error("Error fetching cart count:", error));
}

// XMLHttpRequest-based cart count updater that parses XML
function updateCartCountXML() {
  return new Promise((resolve, reject) => {
    try {
      const xhttp = new XMLHttpRequest();
      xhttp.open("GET", "/cart/count.xml", true);
      xhttp.setRequestHeader("Accept", "application/xml");
      xhttp.onreadystatechange = () => {
        if (xhttp.readyState === 4) {
          if (xhttp.status === 200 && xhttp.responseText) {
            let xmlDoc = xhttp.responseXML;
            if (!xmlDoc) {
              // Fallback if responseXML is null
              xmlDoc = new window.DOMParser().parseFromString(
                xhttp.responseText,
                "application/xml"
              );
            }
            const countNode = xmlDoc && xmlDoc.getElementsByTagName("count")[0];
            if (countNode) {
              const countValue = Number.parseInt(
                countNode.textContent || "0",
                10
              );
              const cartCountElement = document.querySelector(".cart-count");
              if (cartCountElement) {
                cartCountElement.textContent = countValue;
                if (countValue === 0) {
                  cartCountElement.classList.add("d-none");
                } else {
                  cartCountElement.classList.remove("d-none");
                }
              }
              return resolve();
            }
          }
          return reject(new Error("Failed to parse /cart/count.xml"));
        }
      };
      xhttp.send();
    } catch (e) {
      reject(e);
    }
  });
}

// Classic XHR function to refresh stock badge on product detail page (read-only, no behavior change)
function refreshProductStockXML(productId) {
  return new Promise((resolve, reject) => {
    try {
      if (!productId) return resolve();
      const xhttp = new XMLHttpRequest();
      xhttp.open("GET", `/products/${productId}/stock.xml`, true);
      xhttp.setRequestHeader("Accept", "application/xml");
      xhttp.onreadystatechange = () => {
        if (xhttp.readyState === 4) {
          if (xhttp.status === 200 && xhttp.responseText) {
            let xmlDoc = xhttp.responseXML;
            if (!xmlDoc) {
              xmlDoc = new window.DOMParser().parseFromString(
                xhttp.responseText,
                "application/xml"
              );
            }
            const stockNode = xmlDoc && xmlDoc.getElementsByTagName("stock")[0];
            const inStockNode =
              xmlDoc && xmlDoc.getElementsByTagName("inStock")[0];
            const badge = document.getElementById("product-stock-badge");
            if (badge && stockNode && inStockNode) {
              const stock = Number.parseInt(stockNode.textContent || "0", 10);
              const inStock = (inStockNode.textContent || "false") === "true";
              if (inStock && stock > 0) {
                badge.textContent = `In Stock (${stock})`;
                badge.classList.remove("bg-danger");
                badge.classList.add("bg-success");
              } else {
                badge.textContent = "Out of Stock";
                badge.classList.remove("bg-success");
                badge.classList.add("bg-danger");
              }
              return resolve();
            }
          }
          return reject(new Error("Failed to parse /products/:id/stock.xml"));
        }
      };
      xhttp.send();
    } catch (e) {
      reject(e);
    }
  });
}

function loadAxios(callback) {
  if (window.axios) {
    callback();
    return;
  }
  const script = document.createElement("script");
  script.src = "https://cdn.jsdelivr.net/npm/axios@1.6.7/dist/axios.min.js";
  script.async = true;
  script.onload = () => callback();
  script.onerror = () => console.warn("[v0] Axios CDN failed to load");
  document.head.appendChild(script);
}
