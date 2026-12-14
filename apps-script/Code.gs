/**
 * Girls Pajama Party — RSVP backend (Google Apps Script)
 *
 * What it does for every RSVP:
 *   1. Adds a row to the "RSVPs" tab of the Google Sheet this script is bound to.
 *   2. Emails the guest a cute confirmation with a calendar invite (.ics) attached
 *      plus an "Add to Google Calendar" button.
 *   3. Emails YOU (the host) a copy so you see diet notes right away.
 *
 * Setup: see README.md in the project folder.
 */

var SHEET_ID = "1J59M4cacolAdiWQihvwUV0XQgGOGmhyEM6x0hrhyx74";  // the "PJ Party RSVPs" Google Sheet
var HOST_EMAIL = "";          // leave "" to use the Google account that owns the script
var EVENT = {
  title: "💖 Girls Pajama Party",
  start: new Date("2026-12-18T19:00:00-08:00"),
  end:   new Date("2026-12-19T02:00:00-08:00"),   // "until whenever"
  address: "2181 Madison Ave, Burnaby, BC",
  unit: "2309",
  buzzer: "7195",
  pageUrl: "https://moaesmaeili.github.io/girls-pj-party/"
};

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var name = String(d.name || "").slice(0, 80).trim();
    var email = String(d.email || "").slice(0, 120).trim();
    var response = String(d.response || "").slice(0, 30);
    var diet = String(d.diet || "").slice(0, 200);
    var note = String(d.note || "").slice(0, 1000);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: "bad input" });

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sheet = getSheet();
      sheet.appendRow([new Date(), name, email, response, diet, note]);
    } finally { lock.releaseLock(); }

    var coming = response !== "Can't make it";
    if (coming) sendGuestConfirmation(name, email, response);
    else sendGuestRegrets(name, email);
    sendHostCopy(name, email, response, diet, note);

    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: String(err) });
  }
}

function doGet() { return json({ ok: true, msg: "PJ party RSVP endpoint is alive 💖" }); }

/* ---------------- helpers ---------------- */

function getSheet() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName("RSVPs") || ss.insertSheet("RSVPs");
  if (sh.getLastRow() === 0) {
    sh.appendRow(["Submitted", "Name", "Email", "Response", "Diet", "Notes"]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#ffc6e5");
  }
  return sh;
}

function hostEmail() { return HOST_EMAIL || Session.getEffectiveUser().getEmail(); }

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function utc(d) { return Utilities.formatDate(d, "UTC", "yyyyMMdd'T'HHmmss'Z'"); }

function icsEscape(t) { return String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }

function buildIcs(name, email) {
  var loc = EVENT.address + ", Unit " + EVENT.unit;
  var desc = "End-of-year girls night! PJs REQUIRED.\nPlay · drink · dance · food · games · talk · gossip (for sure) · enjoy.\n\n"
    + "Unit " + EVENT.unit + " · Buzzer " + EVENT.buzzer + "\n7 PM until whenever.";
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PJ Party//EN", "CALSCALE:GREGORIAN", "METHOD:REQUEST",
    "BEGIN:VEVENT",
    "UID:girls-pj-party-2026-12-18@pjparty",
    "DTSTAMP:" + utc(new Date()),
    "DTSTART:" + utc(EVENT.start),
    "DTEND:" + utc(EVENT.end),
    "SUMMARY:" + icsEscape(EVENT.title),
    "LOCATION:" + icsEscape(loc),
    "DESCRIPTION:" + icsEscape(desc),
    "ORGANIZER;CN=PJ Party:mailto:" + hostEmail(),
    "ATTENDEE;CN=" + icsEscape(name) + ";RSVP=FALSE;PARTSTAT=ACCEPTED:mailto:" + email,
    "STATUS:CONFIRMED", "SEQUENCE:0",
    "BEGIN:VALARM", "TRIGGER:-PT3H", "ACTION:DISPLAY", "DESCRIPTION:PJ party tonight!", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
}

function googleCalLink() {
  return "https://calendar.google.com/calendar/render?action=TEMPLATE"
    + "&text=" + encodeURIComponent(EVENT.title)
    + "&dates=" + utc(EVENT.start) + "/" + utc(EVENT.end)
    + "&location=" + encodeURIComponent(EVENT.address + ", Unit " + EVENT.unit)
    + "&details=" + encodeURIComponent("PJs required! Unit " + EVENT.unit + " · Buzzer " + EVENT.buzzer);
}

function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

function sendGuestConfirmation(name, email, response) {
  var maybe = response === "Maybe";
  var maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(EVENT.address);
  var html =
    '<div style="background:#ffc6e5;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;color:#2a0a3d">'
    + '<div style="max-width:520px;margin:0 auto;background:#fff6fb;border:4px solid #2a0a3d;border-radius:28px;padding:28px 22px;text-align:center">'
    + '<div style="font-size:56px">' + (maybe ? "🤞" : "🎉") + '</div>'
    + '<h1 style="margin:6px 0;font-size:30px;color:#ff2e93">' + (maybe ? "Fingers crossed, " : "YAY, ") + esc(name) + '!</h1>'
    + '<p style="font-size:16px;font-weight:bold;margin:0 0 18px">' + (maybe ? "You're on the maybe list — we really hope you can make it 💖" : "You're on the list for the Girls Pajama Party 💖") + '</p>'
    + '<div style="background:#2a0a3d;color:#fff;border-radius:20px;padding:16px 18px;text-align:left;font-size:15px;line-height:1.7">'
    + '<b style="color:#ff7ac2">📅 When</b> Friday, Dec 18, 2026 · 7 PM → whenever<br>'
    + '<b style="color:#ff7ac2">📍 Where</b> ' + esc(EVENT.address) + '<br>'
    + '<b style="color:#ff7ac2">🚪 Unit</b> #' + EVENT.unit + ' &nbsp; <b style="color:#ff7ac2">🔔 Buzzer</b> ' + EVENT.buzzer + '<br>'
    + '<b style="color:#ff7ac2">🩳 Dress code</b> PAJAMAS (mandatory!)'
    + '</div>'
    + '<p style="margin:18px 0 8px;font-weight:bold">The plan: play · drink · dance · food · games · talk · gossip (for sure) · enjoy ✨</p>'
    + '<a href="' + googleCalLink() + '" style="display:inline-block;margin:12px 4px 0;background:#ff2e93;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border:3px solid #2a0a3d;border-radius:14px">📆 Add to Google Calendar</a>'
    + '<a href="' + maps + '" style="display:inline-block;margin:12px 4px 0;background:#fff;color:#2a0a3d;text-decoration:none;font-weight:bold;padding:12px 20px;border:3px solid #2a0a3d;border-radius:14px">🗺️ Open map</a>'
    + '<p style="font-size:13px;opacity:.75;margin-top:18px">Using Apple Calendar or Outlook? Open the attached <b>invite.ics</b> to add it.</p>'
    + (EVENT.pageUrl ? '<p style="font-size:13px"><a href="' + EVENT.pageUrl + '" style="color:#6b2bd9">Change your RSVP</a></p>' : '')
    + '</div></div>';

  var plain = "Hi " + name + "! You're " + (maybe ? "a maybe" : "on the list") + " for the Girls Pajama Party.\n\n"
    + "When: Friday Dec 18, 2026, 7 PM until whenever\nWhere: " + EVENT.address + ", Unit " + EVENT.unit + " (buzzer " + EVENT.buzzer + ")\n"
    + "Dress code: PAJAMAS!\n\nAdd to Google Calendar: " + googleCalLink() + "\nOr open the attached invite.ics.";

  var ics = Utilities.newBlob(buildIcs(name, email), "text/calendar; method=REQUEST; charset=UTF-8", "invite.ics");

  MailApp.sendEmail({
    to: email,
    subject: (maybe ? "🤞 " : "💖 ") + "You're in! Girls Pajama Party · Fri Dec 18",
    body: plain,
    htmlBody: html,
    name: "Girls PJ Party 💖",
    replyTo: hostEmail(),
    attachments: [ics]
  });
}

function sendGuestRegrets(name, email) {
  MailApp.sendEmail({
    to: email,
    subject: "🥺 We'll miss you at the PJ party!",
    body: "Hi " + name + ", thanks for letting us know! We'll miss you (and we'll gossip about you lovingly 💜). If plans change, just RSVP again.",
    name: "Girls PJ Party 💖",
    replyTo: hostEmail()
  });
}

function sendHostCopy(name, email, response, diet, note) {
  MailApp.sendEmail({
    to: hostEmail(),
    subject: "PJ Party RSVP: " + name + " — " + response,
    body: "Name: " + name + "\nEmail: " + email + "\nResponse: " + response
      + "\nDiet: " + (diet || "(none)") + "\nNotes: " + (note || "(none)")
      + "\n\nAll RSVPs: " + SpreadsheetApp.openById(SHEET_ID).getUrl(),
    replyTo: email
  });
}

/** Run this once from the editor to grant permissions and send yourself a test email. */
function testSetup() {
  var me = hostEmail();
  doPost({ postData: { contents: JSON.stringify({ name: "Test Bestie", email: me, response: "Coming", diet: "Vegan", note: "this is a test" }) } });
}
