document.addEventListener("DOMContentLoaded", () => {
    // Shared state
    const defaultUPI = "merchant@upi";
    const defaultQR = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNTAiIGhlaWdodD0iMTUwIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZWVlIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5Ij5ObyBRUiBDb2RlPC90ZXh0Pjwvc3ZnPg==";
    
    let savedUPI = localStorage.getItem("upi_id") || defaultUPI;
    let savedQR = localStorage.getItem("qr_code") || defaultQR;

    // --- PAYMENT PAGE LOGIC ---
    if (document.getElementById("main-payment-container")) {
        const displayEl = document.getElementById("display-upi-id");
        const qrImg = document.getElementById("qr-code-img");
        
        if(displayEl) displayEl.textContent = savedUPI;
        if(qrImg) qrImg.src = savedQR;

        // Timer Logic
        let timeLeft = 300; // 5 minutes in seconds
        const timerElement = document.getElementById("timer");
        const upiButtons = document.getElementById("upi-buttons");
        const utrSubmit = document.getElementById("utr-submit");
        const utrInput = document.getElementById("utr-input");

        const timerInterval = setInterval(() => {
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                if(timerElement) timerElement.textContent = "00:00";
                
                const buttons = document.querySelectorAll(".app-btn");
                buttons.forEach(btn => btn.disabled = true);
                if(utrSubmit) utrSubmit.disabled = true;
                if(utrInput) utrInput.disabled = true;
                
                if(upiButtons) {
                    upiButtons.style.opacity = "0.5";
                    upiButtons.style.pointerEvents = "none";
                }
                return;
            }
            
            timeLeft--;
            const minutes = Math.floor(timeLeft / 60);
            const seconds = timeLeft % 60;
            if(timerElement) {
                timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        }, 1000);

        // Deep Link Logic
        window.payWith = function(app) {
            const amount = "100.00";
            const pn = encodeURIComponent("Payment");
            const pa = encodeURIComponent(savedUPI); // Encoded safely
            
            let deepLink = "";
            let playStoreLink = "";

            if (app === 'paytm') {
                deepLink = `paytmmp://pay?pa=${pa}&pn=${pn}&am=${amount}&cu=INR`;
                playStoreLink = "https://play.google.com/store/apps/details?id=net.one97.paytm";
            } else if (app === 'phonepe') {
                deepLink = `phonepe://pay?pa=${pa}&pn=${pn}&am=${amount}&cu=INR`;
                playStoreLink = "https://play.google.com/store/apps/details?id=com.phonepe.app";
            } else if (app === 'gpay') {
                // tez:// works perfectly for Google Pay
                deepLink = `tez://upi/pay?pa=${pa}&pn=${pn}&am=${amount}&cu=INR`;
                playStoreLink = "https://play.google.com/store/apps/details?id=com.google.android.apps.nbu.paisa.user";
            }
            
            const start = Date.now();
            
            // Try to open the app
            window.location.href = deepLink;

            // Fallback to Play Store if app is not installed
            setTimeout(function() {
                // If the app successfully opened, the browser tab goes to the background (document.hidden = true)
                // If it is still active after 1.5 seconds, we redirect to Play Store
                if (Date.now() - start < 2000 && !document.hidden) {
                    window.location.href = playStoreLink;
                }
            }, 1500);
        };

        // Copy UPI Function
        window.copyUPI = function() {
            navigator.clipboard.writeText(savedUPI).then(() => {
                alert("UPI ID Copied!");
            }).catch(err => {
                console.error('Could not copy text: ', err);
            });
        };

        // Download QR
        window.downloadQR = function() {
            if(!savedQR.startsWith("data:")) {
                alert("Please upload a valid QR code in the settings first.");
                return;
            }
            try {
                const a = document.createElement('a');
                a.href = savedQR;
                a.download = 'Payment_QR';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            } catch (e) {
                window.open(savedQR, '_blank');
            }
        };

        // Handle UTR Submission
        const utrForm = document.getElementById("utr-form");
        if(utrForm) {
            utrForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const utr = document.getElementById("utr-input").value.trim();
                if (utr.length === 12) {
                    document.getElementById("success-modal").classList.remove("hidden");
                }
            });
        }
    }

    // --- ADMIN PAGE LOGIC ---
    if (document.getElementById("admin-settings-container")) {
        const adminUPIInput = document.getElementById("admin-upi-id");
        const qrPreview = document.getElementById("qr-preview");

        // Init UI
        if(adminUPIInput) adminUPIInput.value = savedUPI === defaultUPI ? "" : savedUPI;
        if (savedQR !== defaultQR && qrPreview) {
            qrPreview.src = savedQR;
            qrPreview.style.display = "block";
        }

        // File upload
        const qrInput = document.getElementById("admin-qr-file");
        if(qrInput) {
            qrInput.addEventListener("change", function() {
                const file = this.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        qrPreview.src = e.target.result;
                        qrPreview.style.display = "block";
                    };
                    reader.readAsDataURL(file);
                }
            });
        }

        window.saveSettings = function() {
            const newUPI = adminUPIInput.value.trim();
            const newQR = qrPreview.getAttribute("src");

            if (newUPI) {
                localStorage.setItem("upi_id", newUPI);
            }
            if (newQR && newQR.startsWith("data:image")) {
                localStorage.setItem("qr_code", newQR);
            }

            const success = document.getElementById("save-success");
            if(success) success.classList.remove("hidden");
            
            setTimeout(() => {
                if(success) success.classList.add("hidden");
            }, 3000);
        };
    }
});
