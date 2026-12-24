"""Read a company's three statements and join them by fiscal year."""

from dataclasses import dataclass
from pathlib import Path

import pandas as pd

from financial_analytics.config import COLUMN_ALIASES, COMPANY_NAMES, STATEMENTS


class StatementError(ValueError):
    """A company's files are missing or cannot be used."""


@dataclass(frozen=True)
class Company:
    ticker: str
    name: str
    currency: str
    statements: pd.DataFrame  # one row per fiscal year, one column per line item


def read_statement(path: Path) -> pd.DataFrame:
    """Read one CSV, indexed by fiscal year in ascending order."""
    frame = pd.read_csv(path)
    frame.columns = frame.columns.str.strip()
    if "fiscalDateEnding" not in frame:
        raise StatementError(f"{path}: no 'fiscalDateEnding' column")
    dates = pd.to_datetime(frame["fiscalDateEnding"], errors="coerce")
    frame = frame[dates.notna()].set_index(dates.dropna().dt.year.rename("year")).sort_index()
    if frame.index.has_duplicates:
        raise StatementError(f"{path}: more than one row for the same fiscal year")
    return frame


def pick_column(frame: pd.DataFrame, aliases: list[str]) -> pd.Series:
    """Return the first alias that holds data. Columns that exist but are empty are skipped."""
    for alias in aliases:
        if alias in frame:
            values = pd.to_numeric(frame[alias], errors="coerce")
            if values.notna().any():
                return values
    return pd.Series(float("nan"), index=frame.index)


def load_company(folder: Path) -> Company:
    """Load ``income.csv``, ``balance.csv`` and ``cashflow.csv`` from one folder."""
    raw = {}
    for statement in STATEMENTS:
        path = folder / f"{statement}.csv"
        if not path.exists():
            raise StatementError(f"{folder.name}: {path.name} is missing")
        raw[statement] = read_statement(path)

    columns = {
        item: pick_column(raw[statement], aliases)
        for statement, items in COLUMN_ALIASES.items()
        for item, aliases in items.items()
    }
    # Building the frame from Series aligns every line item on its year, so a statement that
    # starts later than the others leaves gaps instead of shifting into the wrong year.
    statements = pd.DataFrame(columns).reindex(raw["income"].index)

    return Company(
        ticker=folder.name,
        name=COMPANY_NAMES.get(folder.name, folder.name),
        currency=_currency(raw["income"]),
        statements=statements,
    )


def load_companies(data_dir: Path) -> list[Company]:
    """Load every company folder inside ``data_dir``, in alphabetical order."""
    if not data_dir.is_dir():
        raise StatementError(f"{data_dir} is not a folder")
    folders = sorted(path for path in data_dir.iterdir() if path.is_dir())
    if not folders:
        raise StatementError(f"no company folders in {data_dir}")
    return [load_company(folder) for folder in folders]


def _currency(income: pd.DataFrame) -> str:
    if "reportedCurrency" in income:
        codes = income["reportedCurrency"].dropna()
        codes = codes[codes.astype(str).str.fullmatch(r"[A-Z]{3}")]
        if not codes.empty:
            return str(codes.iloc[-1])
    return "USD"
