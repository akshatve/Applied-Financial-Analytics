import pandas as pd
import pytest

from financial_analytics.loader import StatementError, load_companies, load_company


def write_company(folder, income, balance, cashflow):
    folder.mkdir()
    for name, rows in (("income", income), ("balance", balance), ("cashflow", cashflow)):
        pd.DataFrame(rows).to_csv(folder / f"{name}.csv", index=False)
    return folder


@pytest.fixture
def company_folder(tmp_path):
    dates = ["2023-12-31", "2022-12-31", "2021-12-31"]
    return write_company(
        tmp_path / "TEST",
        income={
            "fiscalDateEnding": dates,
            "reportedCurrency": "TWD",
            "totalRevenue": [300, 200, 100],
        },
        balance={
            "fiscalDateEnding": dates,
            "longTermDebtNoncurrent": [None, None, None],
            "longTermDebt": [30, 20, 10],
        },
        cashflow={"fiscalDateEnding": dates[:2], "operatingCashflow": [33, 22]},
    )


def test_years_are_sorted_oldest_first(company_folder):
    statements = load_company(company_folder).statements
    assert list(statements.index) == [2021, 2022, 2023]
    assert list(statements["revenue"]) == [100, 200, 300]


def test_statements_are_joined_by_year_not_by_row(company_folder):
    cash_flow = load_company(company_folder).statements["operating_cash_flow"]
    assert pd.isna(cash_flow[2021])
    assert cash_flow[2022] == 22
    assert cash_flow[2023] == 33


def test_empty_columns_fall_through_to_the_next_alias(company_folder):
    assert list(load_company(company_folder).statements["long_term_debt"]) == [10, 20, 30]


def test_currency_comes_from_the_income_statement(company_folder):
    assert load_company(company_folder).currency == "TWD"


def test_missing_statement_is_reported(company_folder):
    (company_folder / "balance.csv").unlink()
    with pytest.raises(StatementError, match="balance.csv is missing"):
        load_company(company_folder)


def test_repeated_fiscal_year_is_rejected(tmp_path):
    quarterly = {"fiscalDateEnding": ["2023-06-30", "2023-12-31"], "totalRevenue": [1, 2]}
    folder = write_company(tmp_path / "Q", quarterly, quarterly, quarterly)
    with pytest.raises(StatementError, match="same fiscal year"):
        load_company(folder)


def test_missing_data_folder_is_reported(tmp_path):
    with pytest.raises(StatementError, match="is not a folder"):
        load_companies(tmp_path / "nowhere")
