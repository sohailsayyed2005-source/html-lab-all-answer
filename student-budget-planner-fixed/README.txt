STUDENT BUDGET & SAVINGS PLANNER
================================

Files
-----
index.html  - Website structure and pages
style.css   - Responsive styling
script.js   - Login/register, budgets, expenses, savings goals, bank/UPI entries and local storage

HOW TO RUN
----------
1. Extract the ZIP file into a folder.
2. Open the folder in Visual Studio Code.
3. Recommended: install the Live Server extension in VS Code.
4. Right-click index.html and select "Open with Live Server".
   Or double-click index.html to open it in a browser. Some browser security
   APIs work best when opened through localhost/Live Server.
5. Register using your name, a 10-digit mobile number and a password of at
   least 6 characters. You will be logged in as a student.
6. Open Dashboard to save income, set category budgets, record purchases with a category and payment method (Cash/UPI/Bank/Card), create savings goals, record bank statement entries and generate UPI payment QR codes.
7. Savings contributions are deducted from the available balance and shown separately. Purchases reduce the balance and appear in both Purchases this month and Transaction history with their category.

ADMIN DEMO
----------
This prototype does not create a default admin account. To enable admin-only
features for a local classroom demo, open the browser's Developer Tools console
on your local website and run the following after registering an account:

const d = JSON.parse(localStorage.getItem('studentBudgetPlannerData_v1'));
d.users.find(u => u.mobile === 'YOUR_REGISTERED_10_DIGIT_MOBILE').role = 'admin';
localStorage.setItem('studentBudgetPlannerData_v1', JSON.stringify(d));
location.reload();

Replace YOUR_REGISTERED_10_DIGIT_MOBILE with the mobile number you registered.
Log out and log in again if the Admin link does not appear immediately.

IMPORTANT LIMITATIONS
---------------------
- This is a client-side academic prototype. It does not connect to a real bank or verify UPI payments.
  Bank transactions are manually entered. UPI QR codes create standard payment intents; the user must
  complete payment in a UPI app and independently verify it. The “I have paid” action only records
  an unverified user statement. Real bank feeds and automatic UPI confirmation require a secure backend
  and an authorized banking/payment-gateway provider.
- Information is stored in the browser's localStorage on this device. Completed goals are moved
  automatically from active goals into the Completed Savings Goals list. Available balance is calculated as monthly income minus purchases and savings contributions. Clearing
  browser site data can remove it. It does not sync across devices.
- Client-side role checks and password hashing are not suitable for a real
  production finance application. Do not use real financial or sensitive data.
- For a public production app, implement authentication and authorization on a
  server, use a server-side database, and apply proper password hashing and
  security controls.
