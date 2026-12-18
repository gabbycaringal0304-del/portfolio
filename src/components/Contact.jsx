import './Contact.css';

// Fill in when Gabriel sends his details, e.g.
// { label: 'Email', value: 'name@example.com', href: 'mailto:name@example.com' }
const CONTACTS = [];

export default function Contact() {
  return (
    <section id="contact" className="contact">
      <h2 className="contact-title">Contact</h2>
      <p className="contact-lead">
        Let&rsquo;s work on your idea <span>together.</span>
        <br />
        Here are the details that you can communicate with me.
      </p>

      {CONTACTS.length > 0 && (
        <ul className="contact-list">
          {CONTACTS.map(contact => (
            <li key={contact.label}>
              <a
                className="contact-item"
                href={contact.href}
                target={contact.href.startsWith('http') ? '_blank' : undefined}
                rel={contact.href.startsWith('http') ? 'noreferrer' : undefined}
              >
                <span className="contact-item-label">{contact.label}</span>
                <span className="contact-item-value">{contact.value}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
