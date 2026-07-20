using System;
using System.Diagnostics;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("밀프랩")]
[assembly: AssemblyDescription("식비와 영양을 한 번에 관리하는 밀프랩 앱")]
[assembly: AssemblyProduct("밀프랩")]
[assembly: AssemblyCompany("Mealprep Lab")]
[assembly: AssemblyVersion("1.0.0.0")]

internal static class MealprepLauncher
{
    [STAThread]
    private static void Main()
    {
        try
        {
            Process.Start(new ProcessStartInfo
            {
                FileName = "https://mealprep-lab.gyuryanglee.chatgpt.site",
                UseShellExecute = true
            });
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                "밀프랩을 열 수 없습니다.\n\n" + ex.Message,
                "밀프랩",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error
            );
        }
    }
}
