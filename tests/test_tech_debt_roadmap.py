"""Regression: the paydown roadmap must terminate when no item fits a sprint's budget."""
import signal
import unittest

from src.rationalization.tech_debt_calculator import create_demo_tech_debt


class PaydownRoadmapTerminates(unittest.TestCase):
    def setUp(self):
        # Fail instead of hanging forever if the infinite loop comes back.
        signal.signal(signal.SIGALRM, lambda *_: (_ for _ in ()).throw(TimeoutError("roadmap did not terminate")))
        signal.alarm(5)

    def tearDown(self):
        signal.alarm(0)

    def test_budget_smaller_than_every_item(self):
        result = create_demo_tech_debt().generate_paydown_roadmap(budget_hours_per_sprint=1)
        self.assertIsNotNone(result)

    def test_budgets_that_used_to_hang(self):
        calc = create_demo_tech_debt()
        for hours in (80, 120):
            self.assertIsNotNone(calc.generate_paydown_roadmap(budget_hours_per_sprint=hours))


if __name__ == "__main__":
    unittest.main()
