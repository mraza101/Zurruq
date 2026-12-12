/**
 * Firestore backup for public enquiry forms (contact + wholesale).
 * Collection: `enquiries` — ensure Firestore rules allow create from unauthenticated clients, e.g.:
 * match /enquiries/{id} { allow create: if true; allow read: if false; }
 */
function getPublicFirestoreDb() {
  if (typeof firebase === 'undefined' || !window.__ZURRUQ_FIREBASE_CONFIG) {
    return null;
  }
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(window.__ZURRUQ_FIREBASE_CONFIG);
    }
    return firebase.firestore();
  } catch (err) {
    console.error('[Zurruq] Firebase initializeApp failed:', err);
    return null;
  }
}

function buildFirestoreEnquiryPayload(formData) {
  const payload = {};
  formData.forEach((value, key) => {
    if (key.startsWith('_')) return;
    const prev = payload[key];
    if (prev === undefined) payload[key] = value;
    else if (value != null && String(value).trim() !== '') payload[key] = value;
  });
  return payload;
}

async function saveEnquiryToFirestore(formData) {
  const db = getPublicFirestoreDb();
  if (!db) {
    console.warn(
      '[Zurruq] Firestore skipped: add firebase-app-compat, firestore-compat, and firebase-public-config.js before main.js.'
    );
    return;
  }
  const data = buildFirestoreEnquiryPayload(formData);
  try {
    await db.collection('enquiries').add({
      ...data,
      submittedAt: firebase.firestore.FieldValue.serverTimestamp(),
      sourcePage: typeof window !== 'undefined' ? window.location.pathname : '',
    });
    console.log('[Zurruq] Enquiry written to Firestore collection "enquiries".');
  } catch (err) {
    console.error('[Zurruq] Firestore write failed:', err.code || err.name, err.message, err);
    throw err;
  }
}

const form = document.getElementById('contact-form');
const params = new URLSearchParams(location.search);
const type = form.elements.enquiry_type;
const product = form.elements.quote_product;
const aliases = {'coffee-green': 'coffee', 'coffee-roasted': 'coffee'};
const chosen = params.get('product');
function preselect(field, value) {
  if (Array.from(field.options).some(option => option.value === value)) field.value = value;
}
preselect(type, params.get('type'));
preselect(product, aliases[chosen] || chosen);
const briefGuidance = {
  quote: ['Buying brief', 'Include the grade, pack size, order quantity and preferred delivery date.'],
  sample: ['Sample requirements', 'Which format and quantity will you need for your trial? Include your evaluation deadline.'],
  qa: ['Documents required', 'Name the documents you need and include the supplier reference or lot number if available.'],
  freight: ['Shipment details', 'Include the collection point, cargo weight, dimensions and target arrival date.'],
  general: ['Your message', 'Tell us what you would like the Dubai trade desk to help with.']
};
function updateBrief() {
  const [label, hint] = briefGuidance[type.value] || briefGuidance.general;
  document.getElementById('brief-label').textContent = label;
  document.getElementById('brief-hint').textContent = hint;
}
type.addEventListener('change', updateBrief);
updateBrief();

form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  const status = document.getElementById('send-status');
  status.textContent = 'Sending your enquiry…';
  const data = new FormData(form);
  if (type.value === 'sample') data.set('sample_product', product.value);
  try {
    const response = await fetch(form.action, {method: 'POST', body: data, headers: {Accept: 'application/json'}});
    if (!response.ok) throw new Error('Delivery failed');
    await Promise.race([
      saveEnquiryToFirestore(data).catch(() => {}),
      new Promise(resolve => setTimeout(resolve, 2500))
    ]);
    location.assign('/thankyou.html');
  } catch {
    status.textContent = 'Your enquiry could not be sent. Please try again or email info@zurruq.com.';
    submit.disabled = false;
  }
});
