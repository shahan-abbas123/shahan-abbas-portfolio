# Shahan Abbas — Portfolio Website

A responsive portfolio website with separate public pages and a password-protected local admin dashboard. It uses Node.js and built-in Node modules only, so there are no third-party packages to install.

## 1. What is included

- Public website: Home, Projects, About, Experience, Education, Skills, Certificates, Contact, and custom pages.
- Admin dashboard: edit profile and page headings/descriptions, update contact details, add or remove education and experience entries, manage skills and languages, edit home-page service cards and collaborations, add certificate images with titles and descriptions, and create extra pages.
- Profile photo upload (also used in the website header and admin branding), project thumbnail upload, and certificate image upload.
- Responsive layouts for desktop, tablet, and mobile screens.
- Lightweight scroll-reveal, hover, and floating-chip animations with reduced-motion support.
- Changes are stored in `data/portfolio.json`; uploaded images are stored in `public/uploads/`.
- Responsive light theme using dark blue, light blue, silver, white, and black.

## 2. Requirements

1. Install **Node.js 18 or newer** from <https://nodejs.org/>. The LTS version is recommended.
2. Install **Visual Studio Code** from <https://code.visualstudio.com/>.

You do not need to install React, a database, or any other packages for this version.

## 3. Open the project in VS Code

1. Extract `shahan-abbas-portfolio.zip` to a folder on your computer.
2. Open Visual Studio Code.
3. Select **File → Open Folder**.
4. Select the extracted `shahan-abbas-portfolio` folder.
5. In VS Code, select **Terminal → New Terminal**.

You should see files such as `server.js`, `package.json`, `data`, and `public` in the Explorer panel.

## 4. Run the website

In the VS Code terminal, run:

```bash
npm start
```

On Windows, you can also double-click `start-portfolio.bat` in the project folder. It opens the local server in a terminal and launches the public site in your browser.

Then open these addresses in your browser:

- Public portfolio: <http://localhost:3000>
- Admin dashboard: <http://localhost:3000/admin>

Keep the terminal running while you use the website. To stop the server, click the terminal and press **Ctrl + C**. Run `npm start` again whenever you want to reopen it.

> Do not open `public/index.html` by double-clicking it. The website needs the local Node server for the admin login, saving, and image uploads to work.

## 5. Admin login

The starter login details are:

- **Username:** `shahanabbas`
- **Password:** `shahanabbas123`

These values are stored in the local `.env` file. To change them, open `.env` in VS Code, update `ADMIN_USERNAME` and `ADMIN_PASSWORD`, save the file, stop the server with **Ctrl + C**, and run `npm start` again.

## 6. How to edit your portfolio

1. Open <http://localhost:3000/admin> and sign in.
2. Select a section from the admin navigation.
3. Edit the fields in that section.
4. Click **Save changes**. Your public website will show the updated information after you refresh it.

### Update your profile photo

Open **Profile & Home → Profile photo → Upload new photo**. Choose a JPG, PNG, WEBP, or GIF image smaller than 5 MB. Then click **Save changes**. The new image is copied into `public/uploads/` and shown in the homepage portrait, public header, and admin profile mark.

### Add a project

1. Open **Projects** in the admin dashboard.
2. Click **Add project**.
3. Enter the real project title, category, and a short description.
4. Upload a thumbnail or preview image.
5. Add a public project URL when one is available.
6. Click **Save changes**. The project will appear on the public Projects page and, when listed among the first three entries, in the home page project preview.

### Add a certificate

1. Open **Certificates** in the admin dashboard.
2. Click **Add certificate**.
3. Enter its title, issuing organization, date (optional), and description.
4. Click **Upload certificate image** and choose the image file.
5. Click **Save changes**.

The certificate will appear on the public **Certificates** page. You can add as many as you need, and remove entries from the admin page.

### Add another website section/page

1. Open **Custom Sections**.
2. Click **Add new section**.
3. Enter a title, a URL slug (lowercase words separated by hyphens), a short description, and page content.
4. Click **Save changes**.

The page will become available in the site's navigation. For example, a slug of `my-projects` creates `/section/my-projects`.

### Other edits

- **About Me:** change the page title, navigation label, summary, paragraphs, highlights, and homepage statistics.
- **Education / Experience / Skills / Certificates:** change each page title and description as well as the content shown on that page.
- **Experience:** add, edit, or remove jobs and achievements. Put each achievement on its own line.
- **Skills & Languages:** put one skill or language on each line.
- **Home Page Services / Collaborations:** edit the home-page service cards, collaboration list, section headings, and closing call-to-action.
- **Contact Details:** edit the contact page title, description, message, and labels. Your actual email, phone, and location are in **Profile & Home**.

## 7. Where your information is stored

- `data/portfolio.json` — all public profile text and section content.
- `public/uploads/` — your profile photo, project thumbnails, and certificate images.
- `.env` — local administrator login details and server port.

Back up the whole project folder to keep your content and uploaded images safe.

## 8. Important security note

This project is configured as a **local portfolio website** for running on your own computer. Do not upload it to public hosting with the starter password. Before making it publicly accessible, change the admin username and password to strong unique values and have the deployment reviewed for production security (HTTPS, persistent sessions, rate limiting, and reliable backups/storage). The current session store is in memory and resets when the server restarts.

## 9. Troubleshooting

- **`npm` is not recognized:** install Node.js, close VS Code completely, reopen it, and try `npm start` again.
- **Port 3000 is already in use:** change `PORT=3000` in `.env` to `PORT=3001`, restart the server, and open <http://localhost:3001>.
- **The admin page does not save:** make sure you opened the site through `http://localhost:3000` and that the terminal is still running.
- **An uploaded image does not appear:** use an image under 5 MB in JPG, PNG, WEBP, or GIF format, upload it again, and click **Save changes**.
