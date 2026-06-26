const queryInput = document.getElementById('query');
const calculateBtn = document.getElementById('calculateBtn');
const resultPanel = document.getElementById('result');

calculateBtn.addEventListener('click', () => {
  const text = queryInput.value.trim();
  if (!text) {
    showResult('Type a question or calculation to get started.', 'error');
    return;
  }
  const answer = processQuery(text);
  renderResult(answer);
});

queryInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    calculateBtn.click();
  }
});

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

function parseNumber(value) {
  return Number(value.replace(/[^0-9.-]+/g, ''));
}

function findPercent(text) {
  const match = text.match(/(\d+(?:\.\d+)?)\s*%/);
  return match ? Number(match[1]) : null;
}

function findMoney(text) {
  const match = text.match(/\$?\s*(-?\d{1,3}(?:,\d{3})*(?:\.\d+)?|-?\d+(?:\.\d+)?)/g);
  if (!match) return null;
  const numbers = match.map(m => parseNumber(m));
  return numbers.length ? numbers[0] : null;
}

function safeEvaluate(expression) {
  try {
    if (!/^[0-9+\-*/().\s]+$/.test(expression)) return null;
    const value = new Function(`return ${expression}`)();
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function transformPercentExpression(input) {
  let expression = input;
  expression = expression.replace(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/gi, '($1/100)*$2');
  expression = expression.replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)');
  expression = expression.replace(/([\d\.]+)\s*\+\s*\(?(\d+(?:\.\d+)?)\/100\)?/g, '($1 + ($2/100)*$1)');
  expression = expression.replace(/([\d\.]+)\s*-\s*\(?(\d+(?:\.\d+)?)\/100\)?/g, '($1 - ($2/100)*$1)');
  return expression;
}

function processQuery(rawText) {
  const text = rawText.toLowerCase();
  const amount = findMoney(text);
  const percent = findPercent(text);

  if (text.includes('tip')) {
    const base = amount ?? 0;
    const rate = percent ?? 15;
    const tip = +(base * (rate / 100)).toFixed(2);
    const total = +(base + tip).toFixed(2);
    return {
      title: 'Tip Calculation',
      summary: `A ${rate}% tip on ${formatCurrency(base)} is ${formatCurrency(tip)}. Total is ${formatCurrency(total)}.`,
      details: [
        `Bill amount: ${formatCurrency(base)}`,
        `Tip rate: ${rate}%`,
        `Tip amount: ${formatCurrency(tip)}`,
        `Total with tip: ${formatCurrency(total)}`
      ]
    };
  }

  if (text.includes('split')) {
    const peopleMatch = text.match(/(\d+)\s*(?:people|persons|friends|people|guests)/);
    const people = peopleMatch ? Number(peopleMatch[1]) : null;
    const taxRate = findPercent(text) ?? (text.includes('with tax') || text.includes('including tax') ? 10 : 0);
    if (amount === null || !people) {
      return { title: 'Split Calculation', summary: 'Please include an amount and number of people to split across.', details: [] };
    }
    const taxAmount = +(amount * (taxRate / 100)).toFixed(2);
    const total = +(amount + taxAmount).toFixed(2);
    const perPerson = +(total / people).toFixed(2);
    return {
      title: 'Split & Tax Calculation',
      summary: `Splitting ${formatCurrency(total)} across ${people} people results in ${formatCurrency(perPerson)} each.`,
      details: [
        `Base amount: ${formatCurrency(amount)}`,
        `Tax rate: ${taxRate}%`,
        `Tax amount: ${formatCurrency(taxAmount)}`,
        `Total amount: ${formatCurrency(total)}`,
        `Per person: ${formatCurrency(perPerson)}`
      ]
    };
  }

  if (text.includes('off') || text.includes('discount')) {
    if (amount === null || percent === null) {
      return { title: 'Discount Calculation', summary: 'Please include a price and discount percentage.', details: [] };
    }
    const discountAmount = +(amount * (percent / 100)).toFixed(2);
    const finalPrice = +(amount - discountAmount).toFixed(2);
    return {
      title: 'Discount Calculation',
      summary: `${percent}% off ${formatCurrency(amount)} saves ${formatCurrency(discountAmount)}, leaving ${formatCurrency(finalPrice)}.`,
      details: [
        `Original price: ${formatCurrency(amount)}`,
        `Discount rate: ${percent}%`,
        `Discount amount: ${formatCurrency(discountAmount)}`,
        `Price after discount: ${formatCurrency(finalPrice)}`
      ]
    };
  }

  const normalized = text.replace(/\$/g, '').replace(/[^0-9+\-*/().%]+/g, ' ').trim();
  const transformed = transformPercentExpression(normalized);
  const result = safeEvaluate(transformed);
  if (result !== null) {
    const formatted = Number.isInteger(result) ? result : +result.toFixed(2);
    return {
      title: 'Calculated Result',
      summary: `${rawText} = ${formatted}`,
      details: [ `Interpreted expression: ${transformed}`, `Result: ${formatted}` ]
    };
  }

  return {
    title: 'Could not calculate',
    summary: 'Try another format, for example: “15% tip on $80” or “split $120 across 3 people with tax”.',
    details: []
  };
}

function renderResult(answer) {
  if (!answer) return;
  const lines = answer.details.map(item => `<p>${item}</p>`).join('');
  resultPanel.innerHTML = `
    <div class="highlight"><strong>${answer.summary}</strong></div>
    <h2>${answer.title}</h2>
    ${lines}
  `;
  resultPanel.classList.remove('hidden');
}

function showResult(message, type) {
  resultPanel.innerHTML = `<div class="highlight"><strong>${message}</strong></div>`;
  resultPanel.classList.remove('hidden');
}
