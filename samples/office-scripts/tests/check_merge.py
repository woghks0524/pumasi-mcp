import unittest
from helper import run
from merge import merge


class Test(unittest.TestCase):
    def test_merge(self):
        old = [{"번호": "1", "이름": "가", "반": "1"}, {"번호": "2", "이름": "나", "반": "2"}]
        new = [{"번호": "2", "이름": "", "반": "3"}, {"번호": "3", "이름": "다", "반": "1"}]
        self.assertEqual(merge(old, new, "번호"), [{"번호": "1", "이름": "가", "반": "1"}, {"번호": "2", "이름": "나", "반": "3"}, {"번호": "3", "이름": "다", "반": "1"}])
        self.assertEqual(old[1]["반"], "2")

    def test_columns(self):
        self.assertEqual(merge([{"번호": "1", "반": "1"}], [{"번호": "2", "동아리": "합창"}], "번호"), [{"번호": "1", "반": "1", "동아리": ""}, {"번호": "2", "반": "", "동아리": "합창"}])

    def test_file(self):
        code, out, _, text = run("merge", "old.csv", "new.csv", out="r.csv")
        self.assertEqual(code, 0); self.assertIn("저장했어요", out)
        self.assertEqual(text.replace("\r\n", "\n"), "\ufeff번호,이름,반,동아리\n1,가람,1반,\n2,나래,2반,합창\n3,다온,,축구\n")

    def test_missing(self):
        code, _, err, _ = run("merge", "none.csv", "new.csv", out="r.csv")
        self.assertEqual(code, 1); self.assertIn("파일이 없어요", err)


unittest.main()
