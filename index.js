"use strict";

const STORAGE_KEY = "kakeiboEntries";
const form = document.querySelector(".entry form");
const dateInput = document.getElementById("date");
const itemInput = document.getElementById("item");
const typeInput = document.getElementById("type");
const amountInput = document.getElementById("amount");
const entryList = document.getElementById("entry-list");
const incomeTotal = document.getElementById("income-total");
const expenseTotal = document.getElementById("expense-total");
const balanceTotal = document.getElementById("balance-total");
const statusMessage = document.getElementById("status-message");
const yenFormatter = new Intl.NumberFormat("ja-JP");

let entries = [];
let canSave = true;

// 保存データにも、フォームと同じ条件を適用する。
function isValidEntry(entry) {
  if (!entry || typeof entry !== "object") return false;

  const date = typeof entry.date === "string" ? entry.date : "";
  const parsedDate = new Date(date);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === date;

  return validDate
    && typeof entry.item === "string"
    && entry.item.trim().length > 0
    && (entry.type === "income" || entry.type === "expense")
    && Number.isSafeInteger(entry.amount)
    && entry.amount >= 1;
}

// 一覧と合計は、常に管理中の配列から作り直す。
function renderEntries() {
  entryList.replaceChildren();
  let income = 0;
  let expense = 0;

  if (entries.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "登録されたデータはありません。";
    row.appendChild(cell);
    entryList.appendChild(row);
  }

  for (const entry of entries) {
    const row = document.createElement("tr");
    const values = [
      entry.date,
      entry.item,
      entry.type === "income" ? "収入" : "支出",
      yenFormatter.format(entry.amount),
    ];

    for (const value of values) {
      const cell = document.createElement("td");
      // 入力内容をHTMLとして解釈させず、文字列として表示する。
      cell.textContent = value;
      row.appendChild(cell);
    }
    entryList.appendChild(row);

    if (entry.type === "income") {
      income += entry.amount;
    } else {
      expense += entry.amount;
    }
  }

  incomeTotal.textContent = `${yenFormatter.format(income)}円`;
  expenseTotal.textContent = `${yenFormatter.format(expense)}円`;
  balanceTotal.textContent = `${yenFormatter.format(income - expense)}円`;
}

function loadEntries() {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (savedData !== null) {
      const savedEntries = JSON.parse(savedData);
      if (!Array.isArray(savedEntries) || !savedEntries.every(isValidEntry)) {
        throw new Error("保存データの形式が正しくありません。");
      }
      entries = savedEntries;
    }
  } catch (error) {
    // 読み込めないデータを、新しい登録で上書きしない。
    canSave = false;
    form.querySelector('button[type="submit"]').disabled = true;
    statusMessage.textContent = "保存データを読み込めませんでした。データを保護するため追加を停止しています。ブラウザーの保存設定や保存データを確認してください。";
  }

  renderEntries();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!canSave || !form.reportValidity()) return;

  const entry = {
    date: dateInput.value,
    item: itemInput.value.trim(),
    type: typeInput.value,
    amount: Number(amountInput.value),
  };

  if (!isValidEntry(entry)) {
    statusMessage.textContent = "日付・品目・収支区分・金額を確認してください。品目は空白以外、金額は1以上の安全に扱える整数で入力してください。";
    return;
  }

  const nextEntries = [...entries, entry];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntries));
  } catch (error) {
    statusMessage.textContent = "保存できませんでした。ブラウザーの保存設定や空き容量を確認し、もう一度追加してください。入力内容は残しています。";
    return;
  }

  // 保存できた場合にだけ、画面と入力欄を更新する。
  entries = nextEntries;
  renderEntries();
  form.reset();
  statusMessage.textContent = "登録データを保存しました。";
});

loadEntries();
