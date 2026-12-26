import { Disclaimer } from '../components/ui'
export default function About() {
  return <div className="page"><h1>About &amp; privacy</h1>
    <div className="panel"><h3>Free</h3><p>Every feature here is free. There are no accounts, payments, adverts or analytics.</p></div>
    <div className="panel"><h3>Privacy policy</h3>
      <p><b>What is stored:</b> birth profiles, preferences, journal, readings, chats and (only if you tick the box) palm photos. All of it stays in this browser on your device. There is no ASTRA server and no database.</p>
      <p><b>What leaves your device:</b> the text you type into a place search goes to Open-Meteo's geocoding service. The site itself is served by GitHub Pages; fonts come from Google Fonts; the AI model is downloaded from Hugging Face and GitHub; the hand detector from jsDelivr and Google. Those services see ordinary request data such as your IP address. Your chart, questions and photos are not sent to any of them.</p>
      <p><b>Deleting:</b> Settings → Delete all data removes your records and photos. The downloaded AI model can be removed by clearing this site's data in your browser.</p>
      <p><b>Security:</b> data is not encrypted by ASTRA. Anyone who can use this browser profile can read it.</p>
      <p><b>Other people:</b> only add someone's birth details or palm with their consent.</p></div>
    <div className="panel"><h3>What is not included</h3><p>Sign-in and cross-device sync, paid plans, an admin dashboard and push or email notifications all need a server. They are left out so the app can run by itself at no cost. Palm lines are traced by you, not detected automatically.</p></div>
    <div className="panel"><h3>Credits</h3><p>astronomy-engine (MIT) · NASA/JPL Horizons reference data for Chiron · WebLLM (Apache-2.0) · Built with Llama (Llama 3.2 Community License) · MediaPipe (Apache-2.0) · Open-Meteo geocoding.</p></div>
    <Disclaimer /></div>
}
