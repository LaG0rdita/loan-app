import {expect, test} from '@playwright/test';
import {HomePage} from '../pages/home-page';
import {LoginPage} from '../pages/login-page';
import {LoanDetailsPage} from '../pages/loan-details-page';
import {IncomePage} from '../pages/income-page';

let homePage: HomePage;
let loginPage: LoginPage;
let loanDetailsPage: LoanDetailsPage;
let incomePage: IncomePage;

test('Complete loan application - blacklisted applicant is declined', async ({page}) => {
    homePage = new HomePage(page);
    loginPage = new LoginPage(page);
    loanDetailsPage = new LoanDetailsPage(page);
    incomePage = new IncomePage(page);

    // 1. Open calculator and apply
    await homePage.open();
    await homePage.calculateLoan();
    await homePage.applyForLoan();

    // 2. Login with blacklisted Smart-ID
    await loginPage.signInWithSmartID('38001010003');

    // 3. Verify Loan Details page
    await expect(loanDetailsPage.loanDetailsTitle).toBeVisible();
    await expect(loanDetailsPage.loanAmount).toHaveText('500 €');

    // 4. Continue to Income page
    await loanDetailsPage.continue();
    await expect(incomePage.incomePageTitle).toBeVisible();

    // 5. Enter sufficient income and request decision
    await incomePage.enterIncome('5000');
    await incomePage.getDecision();

    // 6. Verify declined decision
    await expect(incomePage.decisionDeclinedTitle).toHaveText('Loan declined');
    await expect(incomePage.decisionDeclinedText).toBeVisible();
});

test('Complete loan application - high salary applicant is approved - mocked', async ({page}) => {
    homePage = new HomePage(page);
    loginPage = new LoginPage(page);
    loanDetailsPage = new LoanDetailsPage(page);
    incomePage = new IncomePage(page);

    // mock backend for decision
    await page.route('**/api/decisions', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                "id": "3a2d37ce-26df-4a99-91a9-c53b4a598907",
                "approved": true,
                "reason": "approved",
                "createdAt": "2026-11-29T19:07:34.623Z"
            }),
        })
    })

    // 1. Open calculator and apply
    await homePage.open();
    await homePage.calculateLoan();
    await homePage.applyForLoan();

    // 2. Login with valid Smart-ID
    await loginPage.signInWithSmartID('39001010001');

    // 3. Verify Loan Details page
    await expect(loanDetailsPage.loanDetailsTitle).toBeVisible();
    await expect(loanDetailsPage.loanAmount).toHaveText('500 €');

    // 4. Continue to Income page
    await loanDetailsPage.continue();
    await expect(incomePage.incomePageTitle).toBeVisible();

    // 5. Enter sufficient income and request decision
    await incomePage.enterIncome('6000');
    await incomePage.getDecision();

    // 6. Verify approved decision
    await expect(incomePage.decisionApprovedTitle).toHaveText('Loan approved!');
    await expect(incomePage.decisionApprovedText).toBeVisible();
});


test('Complete loan application - low salary applicant is declined - mocked', async ({page}) => {
    homePage = new HomePage(page);
    loginPage = new LoginPage(page);
    loanDetailsPage = new LoanDetailsPage(page);
    incomePage = new IncomePage(page);

    // mock backend for decision
    await page.route('**/api/decisions', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                "id": "97cadd2e-b58b-47d0-8483-24f208a9972e",
                "approved": false,
                "reason": "insufficient_income",
                "createdAt": "2026-11-29T19:26:47.019Z"
            }),
        });
    });

    // 1. Open calculator and apply
    await homePage.open();
    await homePage.enterLoanAmount('6000');
    await homePage.calculateLoan();
    await homePage.applyForLoan();

    // 2. Login with valid Smart-ID
    await loginPage.signInWithSmartID('39001010001');

    // 3. Verify Loan Details page
    await expect(loanDetailsPage.loanDetailsTitle).toBeVisible();
    await expect(loanDetailsPage.loanAmount).toHaveText('6000 €');

    // 4. Continue to Income page
    await loanDetailsPage.continue();
    await expect(incomePage.incomePageTitle).toBeVisible();

    // 5. Enter low income and request decision
    await incomePage.enterIncome('500');
    await incomePage.getDecision();

    // 6. Verify declined decision
    await expect(incomePage.decisionDeclinedTitle).toHaveText('Loan declined');
    await expect(incomePage.decisionDeclinedText).toBeVisible();
});
