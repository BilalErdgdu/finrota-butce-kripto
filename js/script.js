/* ==========================================================================
   FinRota — Kişisel Bütçe ve Kripto Eğitim Rehberi | Harici JavaScript
   Öğrenci: Bilal Erdoğdu (25151513020)
   Özellikler:
     1. Koyu / Aydınlık tema değiştirme (localStorage)
     2. Mobil hamburger menü
     3. Gelir-Gider ekleme, silme, filtreleme, oran çubuğu (localStorage)
     4. Kripto Kâr/Zarar ve Aylık Birikim hesaplayıcıları
     5. Güvenlik kontrol listesi ilerleme göstergesi
     6. İletişim & öneri formu doğrulama
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const formatTL = (num) =>
    new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: "TRY",
      maximumFractionDigits: 2
    }).format(num);

  /* ------------------------------------------------------------------------
     1. Koyu / Aydınlık Tema
     ------------------------------------------------------------------------ */
  const themeBtn = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("finrota-theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);

  const updateThemeBtn = (theme) => {
    if (!themeBtn) return;
    themeBtn.textContent = theme === "dark" ? "☀️ Açık Tema" : "🌙 Koyu Tema";
    themeBtn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  };
  updateThemeBtn(savedTheme);

  themeBtn?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("finrota-theme", next);
    updateThemeBtn(next);
  });

  /* ------------------------------------------------------------------------
     2. Mobil Hamburger Menü
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  menuToggle?.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });

  /* ------------------------------------------------------------------------
     3. Bütçe Takip Paneli (butce.html)
     ------------------------------------------------------------------------ */
  const txForm = document.getElementById("txForm");
  const txBody = document.getElementById("txTableBody");

  if (txForm && txBody) {
    const defaultTransactions = [
      { id: 1, title: "Aylık Burs / Harçlık", type: "gelir", category: "Gelir", amount: 8500, date: "2026-12-01" },
      { id: 2, title: "Yurt / Kira Payı", type: "gider", category: "Konaklama", amount: 3200, date: "2026-12-03" },
      { id: 3, title: "Market Alışverişi", type: "gider", category: "Gıda", amount: 1450, date: "2026-12-10" },
      { id: 4, title: "Ulaşım Kartı", type: "gider", category: "Ulaşım", amount: 450, date: "2026-12-12" }
    ];

    let transactions = JSON.parse(localStorage.getItem("finrota-tx") || "null") || defaultTransactions;
    let activeTxFilter = "all";

    const saveTransactions = () => {
      localStorage.setItem("finrota-tx", JSON.stringify(transactions));
    };

    const renderTransactions = () => {
      let totalIncome = 0;
      let totalExpense = 0;
      transactions.forEach((tx) => {
        if (tx.type === "gelir") totalIncome += Number(tx.amount);
        else totalExpense += Number(tx.amount);
      });

      const balance = totalIncome - totalExpense;
      document.getElementById("totalIncome").textContent = formatTL(totalIncome);
      document.getElementById("totalExpense").textContent = formatTL(totalExpense);
      document.getElementById("netBalance").textContent = formatTL(balance);

      const sum = totalIncome + totalExpense;
      const incomePct = sum > 0 ? Math.round((totalIncome / sum) * 100) : 50;
      const expensePct = sum > 0 ? 100 - incomePct : 50;
      document.getElementById("incomeBar").style.width = `${incomePct}%`;
      document.getElementById("expenseBar").style.width = `${expensePct}%`;
      document.getElementById("incomePctText").textContent = `Gelir: %${incomePct}`;
      document.getElementById("expensePctText").textContent = `Gider: %${expensePct}`;

      const filtered = transactions.filter((tx) =>
        activeTxFilter === "all" ? true : tx.type === activeTxFilter
      );

      if (filtered.length === 0) {
        txBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);">Bu filtrede kayıt bulunmuyor.</td></tr>';
        return;
      }

      txBody.innerHTML = filtered
        .map(
          (tx) => `
          <tr>
            <td>${tx.title}</td>
            <td><span class="badge ${tx.type === "gelir" ? "badge-income" : "badge-expense"}">${tx.type === "gelir" ? "Gelir" : "Gider"}</span></td>
            <td>${tx.category}</td>
            <td>${tx.date}</td>
            <td class="num">${tx.type === "gelir" ? "+" : "-"}${formatTL(tx.amount)}</td>
            <td><button type="button" class="btn-danger-sm delete-tx" data-id="${tx.id}" aria-label="${tx.title} kaydını sil">Sil</button></td>
          </tr>`
        )
        .join("");
    };

    txForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!txForm.checkValidity()) {
        txForm.reportValidity();
        return;
      }

      const newTx = {
        id: Date.now(),
        title: document.getElementById("txTitle").value.trim(),
        type: document.getElementById("txType").value,
        category: document.getElementById("txCategory").value,
        amount: parseFloat(document.getElementById("txAmount").value),
        date: document.getElementById("txDate").value
      };

      transactions.unshift(newTx);
      saveTransactions();
      renderTransactions();
      txForm.reset();
      document.getElementById("txDate").value = new Date().toISOString().split("T")[0];
    });

    txBody.addEventListener("click", (event) => {
      const delBtn = event.target.closest(".delete-tx");
      if (!delBtn) return;
      const id = Number(delBtn.dataset.id);
      transactions = transactions.filter((tx) => tx.id !== id);
      saveTransactions();
      renderTransactions();
    });

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTxFilter = btn.dataset.filter;
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderTransactions();
      });
    });

    document.getElementById("resetDemoData")?.addEventListener("click", () => {
      transactions = [...defaultTransactions];
      saveTransactions();
      renderTransactions();
    });

    const dateInput = document.getElementById("txDate");
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().split("T")[0];
    }
    renderTransactions();
  }

  /* ------------------------------------------------------------------------
     4. Kripto Kâr / Zarar Hesaplayıcı (hesaplayici.html)
     ------------------------------------------------------------------------ */
  const cryptoForm = document.getElementById("cryptoCalcForm");
  if (cryptoForm) {
    cryptoForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!cryptoForm.checkValidity()) {
        cryptoForm.reportValidity();
        return;
      }

      const invested = parseFloat(document.getElementById("investAmount").value);
      const buyPrice = parseFloat(document.getElementById("buyPrice").value);
      const sellPrice = parseFloat(document.getElementById("sellPrice").value);
      const feePct = parseFloat(document.getElementById("feePct").value) || 0;

      const coinQty = invested / buyPrice;
      const grossValue = coinQty * sellPrice;
      const fees = (invested + grossValue) * (feePct / 100);
      const netValue = grossValue - fees;
      const profit = netValue - invested;
      const roi = (profit / invested) * 100;

      const statusText = profit >= 0 ? "Tahmini Kâr" : "Tahmini Zarar";
      const resultEl = document.getElementById("cryptoResult");
      resultEl.innerHTML = `
        <p><strong>Alınan Adet:</strong> ${coinQty.toFixed(6)} birim</p>
        <p><strong>Tahmini Komisyon Toplamı:</strong> ${formatTL(fees)}</p>
        <p><strong>Net Çıkış Tutarı:</strong> ${formatTL(netValue)}</p>
        <p style="font-size:1.1rem;font-weight:800;color:${profit >= 0 ? "var(--income)" : "var(--expense)"};">
          ${statusText}: ${profit >= 0 ? "+" : ""}${formatTL(profit)} (%${roi.toFixed(2)})
        </p>`;
    });
  }

  /* Aylık Birikim (Bileşik Büyüme) Hesaplayıcı */
  const savingsForm = document.getElementById("savingsCalcForm");
  if (savingsForm) {
    savingsForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!savingsForm.checkValidity()) {
        savingsForm.reportValidity();
        return;
      }

      const monthly = parseFloat(document.getElementById("monthlySave").value);
      const months = parseInt(document.getElementById("saveMonths").value, 10);
      const annualRate = parseFloat(document.getElementById("annualRate").value) || 0;

      const monthlyRate = annualRate / 100 / 12;
      let total = 0;
      for (let i = 0; i < months; i++) {
        total = (total + monthly) * (1 + monthlyRate);
      }
      const contributed = monthly * months;
      const gain = total - contributed;

      document.getElementById("savingsResult").innerHTML = `
        <p><strong>Toplam Yatırılan Ana Para:</strong> ${formatTL(contributed)}</p>
        <p><strong>Tahmini Getiri Katkısı:</strong> ${formatTL(gain)}</p>
        <p style="font-size:1.1rem;font-weight:800;color:var(--primary);">
          Dönem Sonu Toplam: ${formatTL(total)}
        </p>`;
    });
  }

  /* ------------------------------------------------------------------------
     5. Güvenlik Kontrol Listesi (rehber.html)
     ------------------------------------------------------------------------ */
  const secList = document.getElementById("securityChecklist");
  const secProgress = document.getElementById("securityProgress");
  if (secList && secProgress) {
    const boxes = secList.querySelectorAll('input[type="checkbox"]');
    const updateSec = () => {
      const done = secList.querySelectorAll('input[type="checkbox"]:checked').length;
      secProgress.textContent = `Güvenlik kontrolü: ${done} / ${boxes.length} madde tamamlandı`;
    };
    boxes.forEach((b) => b.addEventListener("change", updateSec));
    updateSec();
  }

  /* ------------------------------------------------------------------------
     6. İletişim Formu Doğrulama (iletisim.html)
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById("contactForm");
  const feedback = document.getElementById("formFeedback");
  if (contactForm && feedback) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!contactForm.checkValidity()) {
        feedback.className = "form-feedback show-error";
        feedback.textContent = "Lütfen zorunlu alanları doğru biçimde doldurunuz.";
        contactForm.reportValidity();
        return;
      }
      const name = document.getElementById("fullName").value.trim();
      feedback.className = "form-feedback show-success";
      feedback.textContent = `Teşekkürler ${name}! Mesajınız başarıyla kaydedildi (demo gönderimi).`;
      contactForm.reset();
    });
  }
});
