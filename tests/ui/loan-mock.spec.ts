import {test, expect} from '@playwright/test';

const URL = 'https://loan-decision.tl-academy.ee/small-loan'


test('default state > calculate with mocked backend > monthly payment shown', async ({page}) => {
    // mock backend response before navigation
    await page.route('**/api/loan-calc?amount=500&period=12', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({paymentAmountMonthly: 34.56}),
        })
    })
    await page.goto(URL);
    await page.getByTestId('id-small-loan-calculator-field-calculate').click();
    // mocked value is displayed
    await expect(
        page.getByTestId('ib-small-loan-calculator-field-monthlyPayment')).toContainText('34.56')
});

test('default state > change amount to 1K > calculate with moecked backend > monthly payment shown', async ({page}) => {

    // mock #1 backend response before navigation
    await page.route('**/api/loan-calc?amount=500&period=12', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({paymentAmountMonthly: 34.56}),
        })
    })

    // mock #2 backend response before navigation
    await page.route('**/api/loan-calc?amount=1000&period=12', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({paymentAmountMonthly: 65.78}),
        })
    })
    await page.goto(URL);
    //default calculation
    await page.getByTestId('id-small-loan-calculator-field-calculate').click();
    await expect(page.getByTestId('ib-small-loan-calculator-field-monthlyPayment')).toContainText('34.56')

    //change amount
    await page.getByTestId('id-small-loan-calculator-field-amount').fill('1000')
    await page.getByTestId('id-small-loan-calculator-field-calculate').click();
    await expect(page.getByTestId('ib-small-loan-calculator-field-monthlyPayment')).toContainText('65.78')

});

test('calculation fails with invalid amount and mocked backend > error is visible', async ({page}) => {
    // mock backend response before navigation
    await page.route('**/api/loan-calc?amount=499&period=12', async (route) => {
        await route.fulfill({
            status: 400,
            contentType: 'application/json',
        })
    })
    await page.goto(URL);
    await page.getByTestId('id-small-loan-calculator-field-amount').fill('499')
    await page.getByTestId('id-small-loan-calculator-field-calculate').click();
    // mocked value is displayed
    await expect(page.getByTestId('id-small-loan-calculator-field-error')).toBeVisible()
});

test('move amount slider to the middle > amount greater than default', async ({page}) => {
    await page.goto(URL);

    const amountInput = page.getByTestId('id-small-loan-calculator-field-amount')
    const amountSlider = page.getByTestId('id-small-loan-calculator-field-amount-slider')

    // default state
    const defaultAmount: string = await amountInput.inputValue()
    expect(defaultAmount).toEqual('500')

    // slider dimensions
    const box = await amountSlider.boundingBox()
    // box may be null
    if (!box) throw new Error('Amount slider is not visible')
    // let's click in the middle of the slider
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x, box.y + box.height / 2)
    await page.mouse.up()

    await page.pause()

    // amount should increase compared to default
    //const newAmount = Number(await amountInput.inputValue())
    //expect(newAmount).toBeGreaterThan(Number(defaultAmount))
});